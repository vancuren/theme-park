import { create } from 'zustand'

export type TileType = 'grass' | 'path' | 'water' | 'entrance'

export type RideType = 'roller_coaster' | 'ferris_wheel' | 'bumper_cars' | 'carousel' | 'haunted_house' | 'water_slide'
export type ShopType = 'ice_cream' | 'burger' | 'drinks' | 'souvenirs'
export type StaffType = 'mechanic' | 'entertainer' | 'janitor' | 'security'
export type VisitorState = 'entering' | 'wandering' | 'walking_to' | 'queuing' | 'riding' | 'eating' | 'leaving' | 'idle'

export interface Position {
  x: number
  y: number
}

export interface RideDefinition {
  type: RideType
  name: string
  cost: number
  excitement: number
  intensity: number
  nausea: number
  capacity: number
  duration: number // seconds
  size: { w: number; h: number }
  color: string
}

export interface ShopDefinition {
  type: ShopType
  name: string
  cost: number
  basePrice: number
  color: string
}

export const RIDE_DEFINITIONS: Record<RideType, RideDefinition> = {
  roller_coaster: { type: 'roller_coaster', name: 'Roller Coaster', cost: 5000, excitement: 9, intensity: 8, nausea: 6, capacity: 12, duration: 60, size: { w: 3, h: 3 }, color: '#ef4444' },
  ferris_wheel: { type: 'ferris_wheel', name: 'Ferris Wheel', cost: 3000, excitement: 5, intensity: 2, nausea: 1, capacity: 20, duration: 90, size: { w: 2, h: 2 }, color: '#3b82f6' },
  bumper_cars: { type: 'bumper_cars', name: 'Bumper Cars', cost: 2500, excitement: 6, intensity: 5, nausea: 2, capacity: 8, duration: 45, size: { w: 2, h: 2 }, color: '#f59e0b' },
  carousel: { type: 'carousel', name: 'Carousel', cost: 1500, excitement: 3, intensity: 1, nausea: 1, capacity: 16, duration: 30, size: { w: 2, h: 2 }, color: '#ec4899' },
  haunted_house: { type: 'haunted_house', name: 'Haunted House', cost: 4000, excitement: 7, intensity: 6, nausea: 3, capacity: 6, duration: 120, size: { w: 2, h: 3 }, color: '#6b21a8' },
  water_slide: { type: 'water_slide', name: 'Water Slide', cost: 3500, excitement: 8, intensity: 7, nausea: 4, capacity: 4, duration: 30, size: { w: 2, h: 3 }, color: '#06b6d4' },
}

export const SHOP_DEFINITIONS: Record<ShopType, ShopDefinition> = {
  ice_cream: { type: 'ice_cream', name: 'Ice Cream Stand', cost: 800, basePrice: 3, color: '#fbbf24' },
  burger: { type: 'burger', name: 'Burger Joint', cost: 1200, basePrice: 5, color: '#b45309' },
  drinks: { type: 'drinks', name: 'Drink Stand', cost: 600, basePrice: 2, color: '#22d3ee' },
  souvenirs: { type: 'souvenirs', name: 'Souvenir Shop', cost: 1000, basePrice: 8, color: '#a855f7' },
}

export interface PlacedRide {
  id: string
  type: RideType
  pos: Position
  condition: number // 0-100
  queue: string[] // visitor IDs in queue
  riders: string[] // visitor IDs currently riding
  isOperating: boolean
  totalRiders: number
  ticketPrice: number
}

export interface PlacedShop {
  id: string
  type: ShopType
  pos: Position
  price: number
  salt: number // 0-100
  sugar: number // 0-100
  caffeine: number // 0-100
  totalSales: number
  revenue: number
}

export interface StaffMember {
  id: string
  type: StaffType
  pos: Position
  targetPos: Position | null
  wage: number
}

export interface VisitorMemory {
  time: number
  event: string
  details: string
  happiness_impact: number
}

export interface Visitor {
  id: string
  name: string
  personality: string
  traits: string[]
  pos: Position
  targetPos: Position | null
  state: VisitorState
  targetId: string | null
  happiness: number
  hunger: number
  thirst: number
  energy: number
  nausea: number
  money: number
  memories: VisitorMemory[]
  aiThought: string | null
  timeInPark: number
  ridesRidden: string[]
  shopsVisited: string[]
}

export interface GameState {
  // Map
  mapWidth: number
  mapHeight: number
  tiles: TileType[][]
  entrancePos: Position

  // Entities
  rides: PlacedRide[]
  shops: PlacedShop[]
  staff: StaffMember[]
  visitors: Visitor[]

  // Economy
  money: number
  ticketPrice: number
  parkRating: number
  totalVisitors: number
  dayNumber: number
  gameSpeed: number // 0 = paused, 1 = normal, 2 = fast, 3 = ultra
  gameTime: number // seconds elapsed in game time

  // Narrator
  narratorMessages: Array<{ text: string; time: number }>

  // Actions
  addRide: (type: RideType, pos: Position) => PlacedRide | null
  addShop: (type: ShopType, pos: Position) => PlacedShop | null
  addPath: (pos: Position) => void
  addStaff: (type: StaffType, pos: Position) => void
  spawnVisitor: () => void
  removeVisitor: (id: string) => void
  updateVisitor: (id: string, updates: Partial<Visitor>) => void
  addVisitorMemory: (id: string, memory: VisitorMemory) => void
  updateRide: (id: string, updates: Partial<PlacedRide>) => void
  updateShop: (id: string, updates: Partial<PlacedShop>) => void
  setMoney: (amount: number) => void
  addMoney: (amount: number) => void
  setGameSpeed: (speed: number) => void
  tick: (dt: number) => void
  addNarratorMessage: (text: string) => void
  isTileEmpty: (x: number, y: number, w?: number, h?: number) => boolean
  isPathConnected: (pos: Position) => boolean
}

let visitorCounter = 0
let entityCounter = 0

const VISITOR_NAMES = [
  'Margaret', 'James', 'Sophie', 'Oliver', 'Emma', 'William', 'Charlotte', 'Henry',
  'Isabella', 'Alexander', 'Mia', 'Benjamin', 'Amelia', 'Lucas', 'Harper', 'Mason',
  'Evelyn', 'Ethan', 'Abigail', 'Logan', 'Emily', 'Jackson', 'Ella', 'Liam',
  'Aria', 'Noah', 'Chloe', 'Aiden', 'Scarlett', 'Sebastian', 'Grace', 'Caleb',
  'Lily', 'Owen', 'Zoe', 'Daniel', 'Nora', 'Matthew', 'Riley', 'Jack',
]

const VISITOR_TRAITS = [
  'thrill-seeker', 'foodie', 'budget-conscious', 'family-oriented',
  'photographer', 'impatient', 'adventurous', 'picky-eater',
  'social-butterfly', 'introvert', 'adrenaline-junkie', 'romantic',
]

const PERSONALITIES = [
  'cheerful and always looking for fun',
  'grumpy but secretly loves roller coasters',
  'a food critic who judges everything',
  'an anxious first-time visitor',
  'a seasoned theme park veteran',
  'a penny-pincher hunting for value',
  'an excitable child at heart',
  'a tired parent trying to keep up',
  'a social media influencer documenting everything',
  'a retired engineer fascinated by ride mechanics',
]

function generateId(): string {
  return `e${++entityCounter}_${Date.now().toString(36)}`
}

function initializeMap(width: number, height: number): TileType[][] {
  const tiles: TileType[][] = []
  for (let y = 0; y < height; y++) {
    tiles[y] = []
    for (let x = 0; x < width; x++) {
      // Add some water features
      if ((x === 0 || x === width - 1 || y === 0 || y === height - 1)) {
        tiles[y][x] = 'grass'
      } else if (x >= 18 && x <= 21 && y >= 18 && y <= 21) {
        tiles[y][x] = 'water'
      } else {
        tiles[y][x] = 'grass'
      }
    }
  }
  // entrance path
  const entranceY = Math.floor(height / 2)
  tiles[entranceY][0] = 'entrance'
  tiles[entranceY][1] = 'path'
  tiles[entranceY][2] = 'path'
  return tiles
}

export const useGameStore = create<GameState>((set, get) => ({
  mapWidth: 40,
  mapHeight: 40,
  tiles: initializeMap(40, 40),
  entrancePos: { x: 0, y: 20 },

  rides: [],
  shops: [],
  staff: [],
  visitors: [],

  money: 50000,
  ticketPrice: 10,
  parkRating: 50,
  totalVisitors: 0,
  dayNumber: 1,
  gameSpeed: 1,
  gameTime: 0,

  narratorMessages: [],

  addRide: (type, pos) => {
    const def = RIDE_DEFINITIONS[type]
    const state = get()
    if (state.money < def.cost) return null
    if (!state.isTileEmpty(pos.x, pos.y, def.size.w, def.size.h)) return null

    const ride: PlacedRide = {
      id: generateId(),
      type,
      pos,
      condition: 100,
      queue: [],
      riders: [],
      isOperating: true,
      totalRiders: 0,
      ticketPrice: Math.ceil(def.excitement),
    }

    set(s => {
      const newTiles = s.tiles.map(row => [...row])
      for (let dy = 0; dy < def.size.h; dy++) {
        for (let dx = 0; dx < def.size.w; dx++) {
          if (pos.y + dy < s.mapHeight && pos.x + dx < s.mapWidth) {
            newTiles[pos.y + dy][pos.x + dx] = 'path'
          }
        }
      }
      return {
        rides: [...s.rides, ride],
        money: s.money - def.cost,
        tiles: newTiles,
      }
    })
    return ride
  },

  addShop: (type, pos) => {
    const def = SHOP_DEFINITIONS[type]
    const state = get()
    if (state.money < def.cost) return null
    if (!state.isTileEmpty(pos.x, pos.y)) return null

    const shop: PlacedShop = {
      id: generateId(),
      type,
      pos,
      price: def.basePrice,
      salt: 50,
      sugar: 50,
      caffeine: 30,
      totalSales: 0,
      revenue: 0,
    }

    set(s => {
      const newTiles = s.tiles.map(row => [...row])
      newTiles[pos.y][pos.x] = 'path'
      return {
        shops: [...s.shops, shop],
        money: s.money - def.cost,
        tiles: newTiles,
      }
    })
    return shop
  },

  addPath: (pos) => {
    set(s => {
      if (pos.x < 0 || pos.x >= s.mapWidth || pos.y < 0 || pos.y >= s.mapHeight) return s
      if (s.tiles[pos.y][pos.x] === 'path') return s
      if (s.tiles[pos.y][pos.x] === 'water') return s
      const cost = 10
      if (s.money < cost) return s
      const newTiles = s.tiles.map(row => [...row])
      newTiles[pos.y][pos.x] = 'path'
      return { tiles: newTiles, money: s.money - cost }
    })
  },

  addStaff: (type, pos) => {
    const wages: Record<StaffType, number> = {
      mechanic: 100, entertainer: 80, janitor: 60, security: 90,
    }
    const staff: StaffMember = {
      id: generateId(),
      type,
      pos: { ...pos },
      targetPos: null,
      wage: wages[type],
    }
    set(s => ({ staff: [...s.staff, staff], money: s.money - 200 }))
  },

  spawnVisitor: () => {
    const state = get()
    const name = VISITOR_NAMES[visitorCounter % VISITOR_NAMES.length]
    const traitCount = 2 + Math.floor(Math.random() * 2)
    const shuffled = [...VISITOR_TRAITS].sort(() => Math.random() - 0.5)
    const traits = shuffled.slice(0, traitCount)
    const personality = PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)]

    const visitor: Visitor = {
      id: generateId(),
      name: `${name} #${++visitorCounter}`,
      personality,
      traits,
      pos: { ...state.entrancePos },
      targetPos: null,
      state: 'entering',
      targetId: null,
      happiness: 70 + Math.floor(Math.random() * 20),
      hunger: 20 + Math.floor(Math.random() * 30),
      thirst: 20 + Math.floor(Math.random() * 30),
      energy: 80 + Math.floor(Math.random() * 20),
      nausea: 0,
      money: 30 + Math.floor(Math.random() * 70),
      memories: [],
      aiThought: null,
      timeInPark: 0,
      ridesRidden: [],
      shopsVisited: [],
    }

    set(s => ({
      visitors: [...s.visitors, visitor],
      totalVisitors: s.totalVisitors + 1,
      money: s.money + s.ticketPrice,
    }))
  },

  removeVisitor: (id) => {
    set(s => ({ visitors: s.visitors.filter(v => v.id !== id) }))
  },

  updateVisitor: (id, updates) => {
    set(s => ({
      visitors: s.visitors.map(v => v.id === id ? { ...v, ...updates } : v),
    }))
  },

  addVisitorMemory: (id, memory) => {
    set(s => ({
      visitors: s.visitors.map(v =>
        v.id === id ? { ...v, memories: [...v.memories, memory] } : v
      ),
    }))
  },

  updateRide: (id, updates) => {
    set(s => ({
      rides: s.rides.map(r => r.id === id ? { ...r, ...updates } : r),
    }))
  },

  updateShop: (id, updates) => {
    set(s => ({
      shops: s.shops.map(sh => sh.id === id ? { ...sh, ...updates } : sh),
    }))
  },

  setMoney: (amount) => set({ money: amount }),
  addMoney: (amount) => set(s => ({ money: s.money + amount })),
  setGameSpeed: (speed) => set({ gameSpeed: speed }),

  addNarratorMessage: (text) => {
    set(s => ({
      narratorMessages: [...s.narratorMessages.slice(-19), { text, time: s.gameTime }],
    }))
  },

  isTileEmpty: (x, y, w = 1, h = 1) => {
    const state = get()
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const tx = x + dx
        const ty = y + dy
        if (tx < 0 || tx >= state.mapWidth || ty < 0 || ty >= state.mapHeight) return false
        if (state.tiles[ty][tx] !== 'grass') return false
      }
    }
    // Check if any rides overlap
    for (const ride of state.rides) {
      const def = RIDE_DEFINITIONS[ride.type]
      if (x < ride.pos.x + def.size.w && x + w > ride.pos.x &&
          y < ride.pos.y + def.size.h && y + h > ride.pos.y) {
        return false
      }
    }
    // Check if any shops overlap
    for (const shop of state.shops) {
      if (x < shop.pos.x + 1 && x + w > shop.pos.x &&
          y < shop.pos.y + 1 && y + h > shop.pos.y) {
        return false
      }
    }
    return true
  },

  isPathConnected: (pos) => {
    const state = get()
    const dirs = [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }]
    for (const dir of dirs) {
      const nx = pos.x + dir.x
      const ny = pos.y + dir.y
      if (nx >= 0 && nx < state.mapWidth && ny >= 0 && ny < state.mapHeight) {
        if (state.tiles[ny][nx] === 'path' || state.tiles[ny][nx] === 'entrance') {
          return true
        }
      }
    }
    return false
  },

  tick: (dt) => {
    set(s => {
      const scaledDt = dt * s.gameSpeed
      if (s.gameSpeed === 0) return s

      const newGameTime = s.gameTime + scaledDt

      // Degrade ride conditions slowly
      const newRides = s.rides.map(ride => ({
        ...ride,
        condition: Math.max(0, ride.condition - scaledDt * 0.01),
        isOperating: ride.condition > 10,
      }))

      // Update park rating based on visitor happiness
      const avgHappiness = s.visitors.length > 0
        ? s.visitors.reduce((sum, v) => sum + v.happiness, 0) / s.visitors.length
        : 50
      const newRating = Math.round(avgHappiness * 0.7 + (s.rides.length * 3) + (s.shops.length * 2))

      return {
        gameTime: newGameTime,
        rides: newRides,
        parkRating: Math.min(100, Math.max(0, newRating)),
        dayNumber: Math.floor(newGameTime / 300) + 1, // 5 min real = 1 day
      }
    })
  },
}))
