import type { Visitor, PlacedRide, PlacedShop, Position } from '../../stores/gameStore'
import { RIDE_DEFINITIONS, SHOP_DEFINITIONS } from '../../stores/gameStore'
import { findPath, findNearestPath } from './PathfindingSystem'
import type { TileType } from '../../stores/gameStore'

// Deterministic local AI — runs every tick, no Gemini needed
export function updateVisitor(
  visitor: Visitor,
  rides: PlacedRide[],
  shops: PlacedShop[],
  tiles: TileType[][],
  mapWidth: number,
  mapHeight: number,
  dt: number,
  callbacks: {
    updateVisitor: (id: string, updates: Partial<Visitor>) => void
    addVisitorMemory: (id: string, memory: { time: number; event: string; details: string; happiness_impact: number }) => void
    updateRide: (id: string, updates: Partial<PlacedRide>) => void
    updateShop: (id: string, updates: Partial<PlacedShop>) => void
    addMoney: (amount: number) => void
    removeVisitor: (id: string) => void
    gameTime: number
  }
) {
  const speed = 2 * dt // tiles per second
  const { updateVisitor: update, addVisitorMemory, updateRide, updateShop, addMoney, removeVisitor, gameTime } = callbacks

  // Update needs over time
  const hungerRate = 0.5 * dt
  const thirstRate = 0.8 * dt
  const energyRate = -0.2 * dt
  const nauseaDecay = -0.3 * dt

  const newHunger = Math.min(100, visitor.hunger + hungerRate)
  const newThirst = Math.min(100, visitor.thirst + thirstRate)
  const newEnergy = Math.max(0, visitor.energy + energyRate)
  const newNausea = Math.max(0, visitor.nausea + nauseaDecay)

  // Happiness affected by needs
  let happinessChange = 0
  if (newHunger > 70) happinessChange -= 0.5 * dt
  if (newThirst > 70) happinessChange -= 0.5 * dt
  if (newEnergy < 20) happinessChange -= 0.3 * dt
  if (newNausea > 50) happinessChange -= 1 * dt

  update(visitor.id, {
    hunger: newHunger,
    thirst: newThirst,
    energy: newEnergy,
    nausea: newNausea,
    happiness: Math.max(0, Math.min(100, visitor.happiness + happinessChange)),
    timeInPark: visitor.timeInPark + dt,
  })

  switch (visitor.state) {
    case 'entering':
      // Walk into the park and start wandering
      update(visitor.id, { state: 'wandering', pos: { x: 2, y: Math.round(mapHeight / 2) } })
      addVisitorMemory(visitor.id, {
        time: gameTime,
        event: 'entered_park',
        details: `Arrived at the park. First impression: ${rides.length} rides and ${shops.length} shops visible.`,
        happiness_impact: 5,
      })
      break

    case 'wandering': {
      // Decide what to do next
      const needsFood = newHunger > 60
      const needsDrink = newThirst > 60

      if ((needsFood || needsDrink) && shops.length > 0) {
        // Find appropriate shop
        const targetShop = needsDrink
          ? shops.find(s => s.type === 'drinks') || shops[0]
          : shops.find(s => s.type === 'burger' || s.type === 'ice_cream') || shops[0]

        const shopPathPos = findNearestPath(tiles, targetShop.pos, mapWidth, mapHeight)
        if (shopPathPos) {
          update(visitor.id, {
            state: 'walking_to',
            targetId: targetShop.id,
            targetPos: shopPathPos,
          })
        }
      } else if (rides.length > 0) {
        // Pick a random ride we haven't been on (or the least visited)
        const unvisited = rides.filter(r => !visitor.ridesRidden.includes(r.id) && r.isOperating)
        const target = unvisited.length > 0
          ? unvisited[Math.floor(Math.random() * unvisited.length)]
          : rides.filter(r => r.isOperating)[Math.floor(Math.random() * rides.filter(r => r.isOperating).length)]

        if (target) {
          const ridePathPos = findNearestPath(tiles, target.pos, mapWidth, mapHeight)
          if (ridePathPos) {
            update(visitor.id, {
              state: 'walking_to',
              targetId: target.id,
              targetPos: ridePathPos,
            })
          }
        }
      }

      // If been in park too long or too unhappy, leave
      if (visitor.timeInPark > 300 || visitor.happiness < 15 || visitor.money <= 0) {
        update(visitor.id, {
          state: 'leaving',
          targetPos: { x: 0, y: Math.round(mapHeight / 2) },
        })
        addVisitorMemory(visitor.id, {
          time: gameTime,
          event: 'leaving_park',
          details: `Decided to leave. Happiness: ${Math.round(visitor.happiness)}. Money remaining: $${Math.round(visitor.money)}.`,
          happiness_impact: 0,
        })
      }
      break
    }

    case 'walking_to': {
      if (!visitor.targetPos) {
        update(visitor.id, { state: 'wandering' })
        break
      }

      // Move towards target
      const dx = visitor.targetPos.x - visitor.pos.x
      const dy = visitor.targetPos.y - visitor.pos.y
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist < 0.3) {
        // Arrived at target
        const targetRide = rides.find(r => r.id === visitor.targetId)
        const targetShop = shops.find(s => s.id === visitor.targetId)

        if (targetRide) {
          // Join queue
          if (targetRide.queue.length < RIDE_DEFINITIONS[targetRide.type].capacity * 2) {
            updateRide(targetRide.id, { queue: [...targetRide.queue, visitor.id] })
            update(visitor.id, { state: 'queuing' })
          } else {
            // Queue too long, get annoyed
            update(visitor.id, {
              state: 'wandering',
              happiness: Math.max(0, visitor.happiness - 10),
            })
            addVisitorMemory(visitor.id, {
              time: gameTime,
              event: 'long_queue',
              details: `Queue for ${RIDE_DEFINITIONS[targetRide.type].name} was too long (${targetRide.queue.length} people). Very frustrating!`,
              happiness_impact: -10,
            })
          }
        } else if (targetShop) {
          // Buy something
          const price = targetShop.price
          if (visitor.money >= price) {
            update(visitor.id, {
              state: 'eating',
              money: visitor.money - price,
              hunger: targetShop.type === 'burger' ? Math.max(0, newHunger - 60) : Math.max(0, newHunger - 30),
              thirst: targetShop.type === 'drinks' ? Math.max(0, newThirst - 70) : Math.max(0, newThirst - 20),
              happiness: visitor.happiness + 5,
              shopsVisited: [...visitor.shopsVisited, targetShop.id],
            })
            updateShop(targetShop.id, {
              totalSales: targetShop.totalSales + 1,
              revenue: targetShop.revenue + price,
            })
            addMoney(price)

            // Salt/sugar effects on happiness
            const saltEffect = targetShop.salt > 70 ? 'very salty' : targetShop.salt < 30 ? 'bland' : 'well-seasoned'
            const sugarEffect = targetShop.sugar > 70 ? 'very sweet' : targetShop.sugar < 30 ? 'not sweet enough' : 'just right'
            addVisitorMemory(visitor.id, {
              time: gameTime,
              event: 'bought_food',
              details: `Bought from ${SHOP_DEFINITIONS[targetShop.type].name} for $${price}. Food was ${saltEffect} and ${sugarEffect}. ${targetShop.sugar > 80 ? 'Way too much sugar!' : ''} ${targetShop.salt > 80 ? 'Need a drink now!' : ''}`,
              happiness_impact: 5,
            })

            // High salt makes thirsty
            if (targetShop.salt > 60) {
              update(visitor.id, { thirst: Math.min(100, newThirst + targetShop.salt * 0.3) })
            }
          } else {
            update(visitor.id, { state: 'wandering', happiness: visitor.happiness - 5 })
            addVisitorMemory(visitor.id, {
              time: gameTime,
              event: 'too_expensive',
              details: `Couldn't afford ${SHOP_DEFINITIONS[targetShop.type].name} at $${price}. Only have $${Math.round(visitor.money)} left.`,
              happiness_impact: -5,
            })
          }
        } else {
          update(visitor.id, { state: 'wandering' })
        }
      } else {
        // Move step
        const moveX = (dx / dist) * speed
        const moveY = (dy / dist) * speed
        update(visitor.id, {
          pos: {
            x: visitor.pos.x + moveX,
            y: visitor.pos.y + moveY,
          },
        })
      }
      break
    }

    case 'queuing': {
      const ride = rides.find(r => r.queue.includes(visitor.id))
      if (!ride) {
        update(visitor.id, { state: 'wandering' })
        break
      }

      // Check if at front of queue and ride has capacity
      const queuePos = ride.queue.indexOf(visitor.id)
      if (queuePos === 0 && ride.riders.length < RIDE_DEFINITIONS[ride.type].capacity && ride.isOperating) {
        // Board the ride
        updateRide(ride.id, {
          queue: ride.queue.filter(id => id !== visitor.id),
          riders: [...ride.riders, visitor.id],
          totalRiders: ride.totalRiders + 1,
        })
        update(visitor.id, { state: 'riding' })
        addMoney(ride.ticketPrice)
        update(visitor.id, { money: visitor.money - ride.ticketPrice })
      }

      // Get impatient in queue
      if (queuePos > 3) {
        update(visitor.id, { happiness: Math.max(0, visitor.happiness - 0.3 * dt) })
      }
      break
    }

    case 'riding': {
      const ride = rides.find(r => r.riders.includes(visitor.id))
      if (!ride) {
        update(visitor.id, { state: 'wandering' })
        break
      }

      // Simulate ride completion (simplified - check if enough time passed)
      // Each tick has a chance to finish the ride
      const rideDef = RIDE_DEFINITIONS[ride.type]
      const finishChance = dt / (rideDef.duration * 0.3) // Average ride time scaled
      if (Math.random() < finishChance) {
        // Ride finished!
        updateRide(ride.id, {
          riders: ride.riders.filter(id => id !== visitor.id),
        })

        const excitementBonus = rideDef.excitement * 2
        const nauseaIncrease = rideDef.nausea * 3
        const happinessGain = excitementBonus - (nauseaIncrease > 40 ? 10 : 0)

        update(visitor.id, {
          state: 'wandering',
          happiness: Math.min(100, visitor.happiness + happinessGain),
          nausea: Math.min(100, newNausea + nauseaIncrease),
          energy: Math.max(0, newEnergy - rideDef.intensity * 2),
          ridesRidden: [...visitor.ridesRidden, ride.id],
        })

        const nauseaReaction = nauseaIncrease > 40 ? ' Feeling very nauseous!' : nauseaIncrease > 20 ? ' A bit dizzy.' : ''
        addVisitorMemory(visitor.id, {
          time: gameTime,
          event: 'rode_ride',
          details: `Rode the ${rideDef.name}! Excitement: ${rideDef.excitement}/10, intensity: ${rideDef.intensity}/10.${nauseaReaction} ${excitementBonus > 15 ? 'What a thrill!' : 'It was okay.'}`,
          happiness_impact: happinessGain,
        })
      }
      break
    }

    case 'eating': {
      // Eating takes a moment, then go back to wandering
      if (Math.random() < dt * 0.5) {
        update(visitor.id, { state: 'wandering' })
      }
      break
    }

    case 'leaving': {
      if (!visitor.targetPos) {
        removeVisitor(visitor.id)
        break
      }

      const dx = visitor.targetPos.x - visitor.pos.x
      const dy = visitor.targetPos.y - visitor.pos.y
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist < 0.5) {
        removeVisitor(visitor.id)
      } else {
        const moveX = (dx / dist) * speed
        const moveY = (dy / dist) * speed
        update(visitor.id, {
          pos: {
            x: visitor.pos.x + moveX,
            y: visitor.pos.y + moveY,
          },
        })
      }
      break
    }

    case 'idle':
      // Random chance to start wandering
      if (Math.random() < dt * 0.3) {
        update(visitor.id, { state: 'wandering' })
      }
      break
  }
}
