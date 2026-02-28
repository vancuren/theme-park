// Server-side world state cache for Gemini context

interface WorldSnapshot {
  worldState: string
  visitors: Array<{
    id: string
    name: string
    personality: string
    traits: string[]
    happiness: number
    hunger: number
    thirst: number
    energy: number
    nausea: number
    money: number
    state: string
    memories: Array<{
      time: number
      event: string
      details: string
      happiness_impact: number
    }>
    ridesRidden: string[]
    shopsVisited: string[]
    timeInPark: number
  }>
  timestamp: number
}

let currentSnapshot: WorldSnapshot | null = null

export function updateWorldSnapshot(data: WorldSnapshot) {
  currentSnapshot = { ...data, timestamp: Date.now() }
}

export function getWorldSnapshot(): WorldSnapshot | null {
  return currentSnapshot
}

export function getVisitorFromSnapshot(visitorId: string) {
  if (!currentSnapshot) return null
  return currentSnapshot.visitors.find(v => v.id === visitorId) || null
}
