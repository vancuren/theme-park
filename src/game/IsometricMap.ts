import * as PIXI from 'pixi.js'
import type { TileType, PlacedRide, PlacedShop, Visitor, StaffMember, Position } from '../stores/gameStore'
import { RIDE_DEFINITIONS, SHOP_DEFINITIONS } from '../stores/gameStore'

export const TILE_WIDTH = 64
export const TILE_HEIGHT = 32

// Convert grid coordinates to screen coordinates (isometric)
export function gridToScreen(gx: number, gy: number): { x: number; y: number } {
  return {
    x: (gx - gy) * (TILE_WIDTH / 2),
    y: (gx + gy) * (TILE_HEIGHT / 2),
  }
}

// Convert screen coordinates to grid coordinates
export function screenToGrid(sx: number, sy: number): { x: number; y: number } {
  return {
    x: Math.floor(sx / TILE_WIDTH + sy / TILE_HEIGHT),
    y: Math.floor(sy / TILE_HEIGHT - sx / TILE_WIDTH),
  }
}

const TILE_COLORS: Record<TileType, number> = {
  grass: 0x4ade80,
  path: 0xd4a574,
  water: 0x60a5fa,
  entrance: 0xfbbf24,
}

function drawIsometricTile(g: PIXI.Graphics, color: number, x: number, y: number, alpha = 1) {
  const hw = TILE_WIDTH / 2
  const hh = TILE_HEIGHT / 2
  g.poly([
    x, y - hh,     // top
    x + hw, y,     // right
    x, y + hh,     // bottom
    x - hw, y,     // left
  ])
  g.fill({ color, alpha })
  g.stroke({ color: 0x000000, alpha: 0.1, width: 1 })
}

export class IsometricRenderer {
  private app: PIXI.Application
  private worldContainer: PIXI.Container
  private groundLayer: PIXI.Container
  private entityLayer: PIXI.Container
  private uiLayer: PIXI.Container
  private groundGraphics: PIXI.Graphics
  private entityGraphics: PIXI.Graphics
  private hoverGraphics: PIXI.Graphics
  private visitorSprites: Map<string, PIXI.Graphics> = new Map()
  private staffSprites: Map<string, PIXI.Graphics> = new Map()

  // Camera
  private cameraX = 0
  private cameraY = 0
  private zoom = 1
  private isDragging = false
  private dragStart = { x: 0, y: 0 }
  private cameraStart = { x: 0, y: 0 }

  // Click callback
  private onTileClick: ((gx: number, gy: number) => void) | null = null
  private onVisitorClick: ((id: string) => void) | null = null
  private onRideClick: ((id: string) => void) | null = null
  private onShopClick: ((id: string) => void) | null = null
  private onHover: ((gx: number, gy: number) => void) | null = null

  // Cached state for entity hit testing
  private cachedRides: PlacedRide[] = []
  private cachedShops: PlacedShop[] = []
  private cachedVisitors: Visitor[] = []

  constructor(app: PIXI.Application) {
    this.app = app

    this.worldContainer = new PIXI.Container()
    this.groundLayer = new PIXI.Container()
    this.entityLayer = new PIXI.Container()
    this.uiLayer = new PIXI.Container()

    this.groundGraphics = new PIXI.Graphics()
    this.entityGraphics = new PIXI.Graphics()
    this.hoverGraphics = new PIXI.Graphics()

    this.groundLayer.addChild(this.groundGraphics)
    this.entityLayer.addChild(this.entityGraphics)
    this.uiLayer.addChild(this.hoverGraphics)

    this.worldContainer.addChild(this.groundLayer)
    this.worldContainer.addChild(this.entityLayer)
    this.worldContainer.addChild(this.uiLayer)

    app.stage.addChild(this.worldContainer)

    // Center camera on map
    this.cameraX = app.screen.width / 2
    this.cameraY = 100

    this.setupControls()
  }

  private setupControls() {
    const canvas = this.app.canvas
    canvas.id = 'game-canvas'

    canvas.addEventListener('pointerdown', (e: PointerEvent) => {
      this.isDragging = true
      this.dragStart = { x: e.clientX, y: e.clientY }
      this.cameraStart = { x: this.cameraX, y: this.cameraY }
    })

    canvas.addEventListener('pointermove', (e: PointerEvent) => {
      const worldPos = this.screenToWorld(e.clientX, e.clientY)
      const grid = screenToGrid(worldPos.x, worldPos.y)
      this.onHover?.(grid.x, grid.y)

      if (this.isDragging) {
        const dx = e.clientX - this.dragStart.x
        const dy = e.clientY - this.dragStart.y
        this.cameraX = this.cameraStart.x + dx
        this.cameraY = this.cameraStart.y + dy
      }
    })

    canvas.addEventListener('pointerup', (e: PointerEvent) => {
      const wasDrag = Math.abs(e.clientX - this.dragStart.x) > 5 ||
                      Math.abs(e.clientY - this.dragStart.y) > 5
      this.isDragging = false

      if (!wasDrag) {
        this.handleClick(e.clientX, e.clientY)
      }
    })

    canvas.addEventListener('wheel', (e: WheelEvent) => {
      e.preventDefault()
      const oldZoom = this.zoom
      this.zoom = Math.max(0.3, Math.min(2, this.zoom - e.deltaY * 0.001))

      // Zoom towards cursor
      const zoomFactor = this.zoom / oldZoom
      const rect = canvas.getBoundingClientRect()
      const cx = e.clientX - rect.left
      const cy = e.clientY - rect.top
      this.cameraX = cx - (cx - this.cameraX) * zoomFactor
      this.cameraY = cy - (cy - this.cameraY) * zoomFactor
    }, { passive: false })
  }

  private screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    const rect = this.app.canvas.getBoundingClientRect()
    const canvasX = screenX - rect.left
    const canvasY = screenY - rect.top
    return {
      x: (canvasX - this.cameraX) / this.zoom,
      y: (canvasY - this.cameraY) / this.zoom,
    }
  }

  private handleClick(screenX: number, screenY: number) {
    const worldPos = this.screenToWorld(screenX, screenY)
    const grid = screenToGrid(worldPos.x, worldPos.y)

    // Check if clicked on a visitor (check closest first)
    let closestVisitor: Visitor | null = null
    let closestDist = 20 // pixel threshold
    for (const visitor of this.cachedVisitors) {
      const sp = gridToScreen(visitor.pos.x, visitor.pos.y)
      const dx = worldPos.x - sp.x
      const dy = worldPos.y - sp.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < closestDist) {
        closestDist = dist
        closestVisitor = visitor
      }
    }
    if (closestVisitor) {
      this.onVisitorClick?.(closestVisitor.id)
      return
    }

    // Check rides
    for (const ride of this.cachedRides) {
      const def = RIDE_DEFINITIONS[ride.type]
      if (grid.x >= ride.pos.x && grid.x < ride.pos.x + def.size.w &&
          grid.y >= ride.pos.y && grid.y < ride.pos.y + def.size.h) {
        this.onRideClick?.(ride.id)
        return
      }
    }

    // Check shops
    for (const shop of this.cachedShops) {
      if (grid.x === shop.pos.x && grid.y === shop.pos.y) {
        this.onShopClick?.(shop.id)
        return
      }
    }

    // Otherwise, tile click
    this.onTileClick?.(grid.x, grid.y)
  }

  setCallbacks(cbs: {
    onTileClick?: (gx: number, gy: number) => void
    onVisitorClick?: (id: string) => void
    onRideClick?: (id: string) => void
    onShopClick?: (id: string) => void
    onHover?: (gx: number, gy: number) => void
  }) {
    this.onTileClick = cbs.onTileClick || null
    this.onVisitorClick = cbs.onVisitorClick || null
    this.onRideClick = cbs.onRideClick || null
    this.onShopClick = cbs.onShopClick || null
    this.onHover = cbs.onHover || null
  }

  renderGround(tiles: TileType[][], mapWidth: number, mapHeight: number) {
    this.groundGraphics.clear()

    for (let y = 0; y < mapHeight; y++) {
      for (let x = 0; x < mapWidth; x++) {
        const tileType = tiles[y]?.[x] || 'grass'
        const { x: sx, y: sy } = gridToScreen(x, y)
        drawIsometricTile(this.groundGraphics, TILE_COLORS[tileType], sx, sy)
      }
    }
  }

  renderEntities(rides: PlacedRide[], shops: PlacedShop[], visitors: Visitor[], staff: StaffMember[]) {
    this.cachedRides = rides
    this.cachedShops = shops
    this.cachedVisitors = visitors

    this.entityGraphics.clear()

    // Draw rides as colored isometric blocks
    for (const ride of rides) {
      const def = RIDE_DEFINITIONS[ride.type]
      const color = parseInt(def.color.replace('#', ''), 16)
      const { x: sx, y: sy } = gridToScreen(ride.pos.x + def.size.w / 2 - 0.5, ride.pos.y + def.size.h / 2 - 0.5)

      // Draw base
      for (let dy = 0; dy < def.size.h; dy++) {
        for (let dx = 0; dx < def.size.w; dx++) {
          const { x: tx, y: ty } = gridToScreen(ride.pos.x + dx, ride.pos.y + dy)
          drawIsometricTile(this.entityGraphics, color, tx, ty, 0.8)
        }
      }

      // Draw a 3D block effect (top face)
      const blockHeight = 15 + def.excitement * 3
      const hw = (TILE_WIDTH * def.size.w) / 2 - 4
      const hh = (TILE_HEIGHT * def.size.h) / 2 - 2

      // Front face
      this.entityGraphics.poly([
        sx - hw, sy,
        sx, sy + hh,
        sx, sy + hh - blockHeight,
        sx - hw, sy - blockHeight,
      ])
      this.entityGraphics.fill({ color: color, alpha: 0.6 })

      // Side face
      this.entityGraphics.poly([
        sx + hw, sy,
        sx, sy + hh,
        sx, sy + hh - blockHeight,
        sx + hw, sy - blockHeight,
      ])
      this.entityGraphics.fill({ color: color, alpha: 0.4 })

      // Top face
      this.entityGraphics.poly([
        sx, sy - hh - blockHeight,
        sx + hw, sy - blockHeight,
        sx, sy + hh - blockHeight - hh,
        sx - hw, sy - blockHeight,
      ])
      this.entityGraphics.fill({ color: color, alpha: 0.9 })

      // Ride status indicator
      if (!ride.isOperating) {
        this.entityGraphics.circle(sx, sy - blockHeight - 10, 5)
        this.entityGraphics.fill({ color: 0xff0000 })
      } else if (ride.queue.length > 0) {
        this.entityGraphics.circle(sx, sy - blockHeight - 10, 4)
        this.entityGraphics.fill({ color: 0x22c55e })
      }

      // Queue count
      if (ride.queue.length > 0) {
        // We'll use a simple text indicator later
      }
    }

    // Draw shops as smaller colored blocks
    for (const shop of shops) {
      const def = SHOP_DEFINITIONS[shop.type]
      const color = parseInt(def.color.replace('#', ''), 16)
      const { x: sx, y: sy } = gridToScreen(shop.pos.x, shop.pos.y)

      drawIsometricTile(this.entityGraphics, color, sx, sy, 0.85)

      // Small roof
      const hw = TILE_WIDTH / 2 - 8
      const hh = TILE_HEIGHT / 2 - 4
      const roofH = 12

      this.entityGraphics.poly([
        sx, sy - hh - roofH,
        sx + hw, sy - roofH,
        sx, sy + hh - roofH,
        sx - hw, sy - roofH,
      ])
      this.entityGraphics.fill({ color, alpha: 0.9 })
    }

    // Draw staff
    for (const s of staff) {
      const { x: sx, y: sy } = gridToScreen(s.pos.x, s.pos.y)
      const staffColors: Record<string, number> = {
        mechanic: 0xf97316,
        entertainer: 0xec4899,
        janitor: 0x22c55e,
        security: 0x3b82f6,
      }
      this.entityGraphics.circle(sx, sy - 6, 5)
      this.entityGraphics.fill({ color: staffColors[s.type] || 0xffffff })
      this.entityGraphics.stroke({ color: 0x000000, width: 1 })

      // Hat/indicator
      this.entityGraphics.circle(sx, sy - 12, 3)
      this.entityGraphics.fill({ color: staffColors[s.type] || 0xffffff })
    }

    // Draw visitors
    for (const visitor of visitors) {
      const { x: sx, y: sy } = gridToScreen(visitor.pos.x, visitor.pos.y)

      // Body
      const hue = visitor.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360
      const bodyColor = this.hslToHex(hue, 70, 60)

      // Shadow
      this.entityGraphics.ellipse(sx, sy + 2, 4, 2)
      this.entityGraphics.fill({ color: 0x000000, alpha: 0.2 })

      // Body
      this.entityGraphics.circle(sx, sy - 4, 4)
      this.entityGraphics.fill({ color: bodyColor })

      // Head
      this.entityGraphics.circle(sx, sy - 10, 3)
      this.entityGraphics.fill({ color: 0xfde68a })
      this.entityGraphics.stroke({ color: 0x000000, width: 0.5 })

      // Happiness indicator
      if (visitor.happiness > 80) {
        // Happy face
        this.entityGraphics.circle(sx, sy - 16, 2)
        this.entityGraphics.fill({ color: 0x22c55e })
      } else if (visitor.happiness < 30) {
        // Sad face
        this.entityGraphics.circle(sx, sy - 16, 2)
        this.entityGraphics.fill({ color: 0xef4444 })
      }

      // Nausea indicator
      if (visitor.nausea > 60) {
        this.entityGraphics.circle(sx + 5, sy - 14, 2)
        this.entityGraphics.fill({ color: 0xa3e635 })
      }

      // AI thought bubble
      if (visitor.aiThought) {
        // Small thought indicator dot
        this.entityGraphics.circle(sx + 6, sy - 18, 1.5)
        this.entityGraphics.fill({ color: 0xffffff, alpha: 0.8 })
        this.entityGraphics.circle(sx + 8, sy - 22, 2)
        this.entityGraphics.fill({ color: 0xffffff, alpha: 0.8 })
      }
    }
  }

  renderHover(hoverTile: { x: number; y: number } | null, isValid: boolean, sizeW = 1, sizeH = 1) {
    this.hoverGraphics.clear()
    if (!hoverTile) return

    for (let dy = 0; dy < sizeH; dy++) {
      for (let dx = 0; dx < sizeW; dx++) {
        const { x: sx, y: sy } = gridToScreen(hoverTile.x + dx, hoverTile.y + dy)
        const hw = TILE_WIDTH / 2
        const hh = TILE_HEIGHT / 2
        this.hoverGraphics.poly([
          sx, sy - hh,
          sx + hw, sy,
          sx, sy + hh,
          sx - hw, sy,
        ])
        this.hoverGraphics.fill({ color: isValid ? 0x22c55e : 0xef4444, alpha: 0.3 })
        this.hoverGraphics.stroke({ color: isValid ? 0x22c55e : 0xef4444, width: 2, alpha: 0.8 })
      }
    }
  }

  updateCamera() {
    this.worldContainer.x = this.cameraX
    this.worldContainer.y = this.cameraY
    this.worldContainer.scale.set(this.zoom)
  }

  private hslToHex(h: number, s: number, l: number): number {
    s /= 100
    l /= 100
    const a = s * Math.min(l, 1 - l)
    const f = (n: number) => {
      const k = (n + h / 30) % 12
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
      return Math.round(255 * color)
    }
    return (f(0) << 16) + (f(8) << 8) + f(4)
  }

  destroy() {
    // Cleanup
    this.visitorSprites.clear()
    this.staffSprites.clear()
  }
}
