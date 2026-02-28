import type { TileType, Position } from '../../stores/gameStore'

interface AStarNode {
  x: number
  y: number
  g: number
  h: number
  f: number
  parent: AStarNode | null
}

export function findPath(
  tiles: TileType[][],
  start: Position,
  end: Position,
  mapWidth: number,
  mapHeight: number,
): Position[] | null {
  const startX = Math.round(start.x)
  const startY = Math.round(start.y)
  const endX = Math.round(end.x)
  const endY = Math.round(end.y)

  if (endX < 0 || endX >= mapWidth || endY < 0 || endY >= mapHeight) return null

  const openSet: AStarNode[] = []
  const closedSet = new Set<string>()

  const startNode: AStarNode = {
    x: startX, y: startY,
    g: 0,
    h: Math.abs(endX - startX) + Math.abs(endY - startY),
    f: 0,
    parent: null,
  }
  startNode.f = startNode.g + startNode.h
  openSet.push(startNode)

  const dirs = [
    { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
  ]

  let iterations = 0
  const maxIterations = 2000

  while (openSet.length > 0 && iterations < maxIterations) {
    iterations++

    // Find node with lowest f
    let lowestIdx = 0
    for (let i = 1; i < openSet.length; i++) {
      if (openSet[i].f < openSet[lowestIdx].f) lowestIdx = i
    }
    const current = openSet.splice(lowestIdx, 1)[0]

    if (current.x === endX && current.y === endY) {
      // Reconstruct path
      const path: Position[] = []
      let node: AStarNode | null = current
      while (node) {
        path.unshift({ x: node.x, y: node.y })
        node = node.parent
      }
      return path
    }

    const key = `${current.x},${current.y}`
    closedSet.add(key)

    for (const dir of dirs) {
      const nx = current.x + dir.x
      const ny = current.y + dir.y
      const nkey = `${nx},${ny}`

      if (nx < 0 || nx >= mapWidth || ny < 0 || ny >= mapHeight) continue
      if (closedSet.has(nkey)) continue

      const tile = tiles[ny]?.[nx]
      if (!tile) continue
      // Can walk on path, entrance, and grass tiles adjacent to rides/shops
      if (tile !== 'path' && tile !== 'entrance' && !(nx === endX && ny === endY)) continue

      const g = current.g + 1
      const h = Math.abs(endX - nx) + Math.abs(endY - ny)
      const f = g + h

      const existing = openSet.find(n => n.x === nx && n.y === ny)
      if (existing && g >= existing.g) continue

      if (existing) {
        existing.g = g
        existing.h = h
        existing.f = f
        existing.parent = current
      } else {
        openSet.push({ x: nx, y: ny, g, h, f, parent: current })
      }
    }
  }

  return null
}

export function findNearestPath(
  tiles: TileType[][],
  pos: Position,
  mapWidth: number,
  mapHeight: number,
): Position | null {
  const dirs = [
    { x: 0, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
    { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 },
  ]

  for (const dir of dirs) {
    const nx = Math.round(pos.x) + dir.x
    const ny = Math.round(pos.y) + dir.y
    if (nx >= 0 && nx < mapWidth && ny >= 0 && ny < mapHeight) {
      if (tiles[ny][nx] === 'path' || tiles[ny][nx] === 'entrance') {
        return { x: nx, y: ny }
      }
    }
  }
  return null
}
