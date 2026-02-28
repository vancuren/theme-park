import * as PIXI from 'pixi.js'
import { IsometricRenderer } from './IsometricMap'
import { updateVisitor } from './systems/VisitorAI'
import { useGameStore } from '../stores/gameStore'
import { useUIStore } from '../stores/uiStore'
import { RIDE_DEFINITIONS, SHOP_DEFINITIONS } from '../stores/gameStore'

export class GameEngine {
  private app: PIXI.Application
  private renderer: IsometricRenderer
  private lastTime = 0
  private spawnTimer = 0
  private isRunning = false

  constructor(app: PIXI.Application) {
    this.app = app
    this.renderer = new IsometricRenderer(app)
    this.setupCallbacks()
  }

  private setupCallbacks() {
    const store = useGameStore
    const ui = useUIStore

    this.renderer.setCallbacks({
      onTileClick: (gx, gy) => {
        const uiState = ui.getState()
        const gameState = store.getState()

        if (gx < 0 || gx >= gameState.mapWidth || gy < 0 || gy >= gameState.mapHeight) return

        switch (uiState.selectedTool) {
          case 'ride':
            if (uiState.selectedRideType) {
              gameState.addRide(uiState.selectedRideType, { x: gx, y: gy })
            }
            break
          case 'shop':
            if (uiState.selectedShopType) {
              gameState.addShop(uiState.selectedShopType, { x: gx, y: gy })
            }
            break
          case 'path':
            gameState.addPath({ x: gx, y: gy })
            break
          case 'staff':
            if (uiState.selectedStaffType) {
              gameState.addStaff(uiState.selectedStaffType, { x: gx, y: gy })
            }
            break
          default:
            ui.getState().clearSelection()
            break
        }
      },

      onVisitorClick: (id) => {
        ui.getState().selectVisitor(id)
      },

      onRideClick: (id) => {
        ui.getState().selectRide(id)
      },

      onShopClick: (id) => {
        ui.getState().selectShop(id)
      },

      onHover: (gx, gy) => {
        ui.getState().setHoverTile({ x: gx, y: gy })
      },
    })
  }

  start() {
    this.isRunning = true
    this.lastTime = performance.now()
    this.app.ticker.add(this.gameLoop.bind(this))
  }

  stop() {
    this.isRunning = false
    this.app.ticker.remove(this.gameLoop.bind(this))
  }

  private gameLoop() {
    if (!this.isRunning) return

    const now = performance.now()
    const rawDt = (now - this.lastTime) / 1000
    this.lastTime = now

    const dt = Math.min(rawDt, 0.1) // Cap dt to prevent physics explosions
    const store = useGameStore.getState()
    const uiState = useUIStore.getState()

    if (store.gameSpeed === 0) {
      this.render(store, uiState)
      return
    }

    const scaledDt = dt * store.gameSpeed

    // Game tick
    store.tick(dt)

    // Spawn visitors
    this.spawnTimer += scaledDt
    const spawnInterval = Math.max(2, 10 - store.rides.length * 0.5)
    if (this.spawnTimer >= spawnInterval && store.visitors.length < 80 && store.rides.length > 0) {
      store.spawnVisitor()
      this.spawnTimer = 0
    }

    // Update each visitor
    const freshState = useGameStore.getState()
    for (const visitor of freshState.visitors) {
      updateVisitor(
        visitor,
        freshState.rides,
        freshState.shops,
        freshState.tiles,
        freshState.mapWidth,
        freshState.mapHeight,
        scaledDt,
        {
          updateVisitor: freshState.updateVisitor,
          addVisitorMemory: freshState.addVisitorMemory,
          updateRide: freshState.updateRide,
          updateShop: freshState.updateShop,
          addMoney: freshState.addMoney,
          removeVisitor: freshState.removeVisitor,
          gameTime: freshState.gameTime,
        }
      )
    }

    this.render(useGameStore.getState(), uiState)
  }

  private render(state: ReturnType<typeof useGameStore.getState>, uiState: ReturnType<typeof useUIStore.getState>) {
    // Render ground tiles
    this.renderer.renderGround(state.tiles, state.mapWidth, state.mapHeight)

    // Render entities
    this.renderer.renderEntities(state.rides, state.shops, state.visitors, state.staff)

    // Render hover indicator
    const hoverTile = uiState.hoverTile
    if (hoverTile && uiState.selectedTool !== 'none') {
      let sizeW = 1, sizeH = 1
      if (uiState.selectedTool === 'ride' && uiState.selectedRideType) {
        const def = RIDE_DEFINITIONS[uiState.selectedRideType]
        sizeW = def.size.w
        sizeH = def.size.h
      }
      const isValid = state.isTileEmpty(hoverTile.x, hoverTile.y, sizeW, sizeH)
      this.renderer.renderHover(hoverTile, isValid, sizeW, sizeH)
    } else {
      this.renderer.renderHover(null, false)
    }

    // Update camera
    this.renderer.updateCamera()
  }

  destroy() {
    this.stop()
    this.renderer.destroy()
  }
}
