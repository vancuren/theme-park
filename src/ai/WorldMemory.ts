import type { GameState, Visitor, PlacedRide, PlacedShop, StaffMember } from '../stores/gameStore'
import { RIDE_DEFINITIONS, SHOP_DEFINITIONS } from '../stores/gameStore'

// Serializes the entire game world state into a structured text format
// that Gemini can consume as context for NPC dialogue and narrator

export function serializeWorldState(state: GameState): string {
  const sections: string[] = []

  // Park overview
  sections.push(`## PARK STATUS
- Day: ${state.dayNumber}
- Cash: $${Math.round(state.money).toLocaleString()}
- Ticket Price: $${state.ticketPrice}
- Park Rating: ${state.parkRating}/100
- Current Visitors: ${state.visitors.length}
- Total Visitors Today: ${state.totalVisitors}
- Game Time: ${formatGameTime(state.gameTime)}`)

  // Rides
  if (state.rides.length > 0) {
    sections.push(`\n## RIDES (${state.rides.length})`)
    for (const ride of state.rides) {
      const def = RIDE_DEFINITIONS[ride.type]
      sections.push(`- ${def.name} [${ride.id}]: condition ${Math.round(ride.condition)}%, ${ride.isOperating ? 'OPEN' : 'CLOSED'}, queue: ${ride.queue.length}, ticket: $${ride.ticketPrice}, total riders: ${ride.totalRiders}, excitement: ${def.excitement}/10, nausea: ${def.nausea}/10`)
    }
  }

  // Shops
  if (state.shops.length > 0) {
    sections.push(`\n## SHOPS (${state.shops.length})`)
    for (const shop of state.shops) {
      const def = SHOP_DEFINITIONS[shop.type]
      sections.push(`- ${def.name} [${shop.id}]: price $${shop.price}, salt: ${shop.salt}%, sugar: ${shop.sugar}%, caffeine: ${shop.caffeine}%, total sales: ${shop.totalSales}, revenue: $${Math.round(shop.revenue)}`)
    }
  }

  // Staff
  if (state.staff.length > 0) {
    sections.push(`\n## STAFF (${state.staff.length})`)
    const staffCounts = state.staff.reduce((acc, s) => {
      acc[s.type] = (acc[s.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    for (const [type, count] of Object.entries(staffCounts)) {
      sections.push(`- ${type}: ${count}`)
    }
  }

  return sections.join('\n')
}

export function serializeVisitor(visitor: Visitor): string {
  const sections: string[] = []

  sections.push(`## VISITOR PROFILE
- Name: ${visitor.name}
- Personality: ${visitor.personality}
- Traits: ${visitor.traits.join(', ')}
- Current State: ${visitor.state}
- Happiness: ${Math.round(visitor.happiness)}/100
- Hunger: ${Math.round(visitor.hunger)}/100
- Thirst: ${Math.round(visitor.thirst)}/100
- Energy: ${Math.round(visitor.energy)}/100
- Nausea: ${Math.round(visitor.nausea)}/100
- Money remaining: $${Math.round(visitor.money)}
- Time in park: ${formatGameTime(visitor.timeInPark)}
- Rides ridden: ${visitor.ridesRidden.length}
- Shops visited: ${visitor.shopsVisited.length}`)

  if (visitor.memories.length > 0) {
    sections.push(`\n## VISITOR MEMORIES (${visitor.memories.length} experiences)`)
    for (const memory of visitor.memories) {
      const emoji = memory.happiness_impact > 0 ? '+' : memory.happiness_impact < 0 ? '-' : '~'
      sections.push(`[${formatGameTime(memory.time)}] ${emoji} ${memory.event}: ${memory.details}`)
    }
  }

  return sections.join('\n')
}

export function serializeAllVisitors(visitors: Visitor[]): string {
  if (visitors.length === 0) return '\n## VISITORS: None in park yet'

  const sections: string[] = [`\n## VISITORS IN PARK (${visitors.length})`]
  for (const v of visitors) {
    const moodEmoji = v.happiness > 70 ? 'happy' : v.happiness > 40 ? 'neutral' : 'unhappy'
    sections.push(`- ${v.name} [${v.id}]: ${moodEmoji}, ${v.state}, happiness ${Math.round(v.happiness)}%, ${v.memories.length} memories, $${Math.round(v.money)} left`)
  }
  return sections.join('\n')
}

export function buildNpcDialogueContext(
  worldState: string,
  visitor: Visitor,
  allVisitors: Visitor[],
  playerMessage?: string,
): string {
  const visitorDetails = serializeVisitor(visitor)
  const otherVisitors = allVisitors
    .filter(v => v.id !== visitor.id)
    .slice(0, 10) // Limit to nearby visitors for context
    .map(v => `${v.name}: ${v.happiness > 70 ? 'happy' : v.happiness > 40 ? 'okay' : 'unhappy'}, doing: ${v.state}`)
    .join('\n  ')

  return `# AI THEME PARK - NPC DIALOGUE CONTEXT

You are roleplaying as a theme park visitor. Stay in character at all times.
Respond naturally as this person would, based on their personality and experiences.
Reference specific rides, shops, and experiences from their memory.
Keep responses to 2-4 sentences. Be expressive and entertaining.
If the visitor is unhappy, be honest about why. If happy, be enthusiastic.
Never break character or mention being an AI.

${worldState}

${visitorDetails}

## NEARBY VISITORS
  ${otherVisitors || 'No one nearby'}

${playerMessage ? `## PLAYER ASKS: "${playerMessage}"` : '## INSTRUCTION: Share your current thoughts about the park based on your experiences so far.'}

Respond as ${visitor.name} in first person:`
}

export function buildNarratorContext(
  worldState: string,
  visitors: Visitor[],
  previousCommentary: string[],
): string {
  const visitorSummary = serializeAllVisitors(visitors)

  // Recent notable events
  const recentEvents = visitors
    .flatMap(v => v.memories.slice(-3).map(m => ({ visitor: v.name, ...m })))
    .sort((a, b) => b.time - a.time)
    .slice(0, 15)
    .map(e => `${e.visitor}: ${e.details}`)
    .join('\n  ')

  const prevComms = previousCommentary.slice(-5).join('\n  ')

  return `# AI THEME PARK - NARRATOR

You are a witty, observant park narrator (think David Attenborough narrating a nature documentary, but about theme park visitors). Provide 1-2 sentences of entertaining commentary about what's happening in the park right now.

Reference specific visitors by name, specific rides, and notable events.
Be funny, insightful, and occasionally sarcastic. Point out interesting patterns.
If something is going wrong (unhappy visitors, broken rides, empty park), mention it wryly.
Never repeat previous commentary. Each observation should be fresh.

${worldState}

${visitorSummary}

## RECENT EVENTS
  ${recentEvents || 'Nothing notable yet'}

## PREVIOUS COMMENTARY (don't repeat these)
  ${prevComms || 'None yet'}

Provide your next observation (1-2 sentences, max 150 words):`
}

function formatGameTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  if (mins > 0) return `${mins}m ${secs}s`
  return `${secs}s`
}
