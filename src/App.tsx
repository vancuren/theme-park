import React, { useEffect, useRef, useState } from 'react'
import * as PIXI from 'pixi.js'
import { GameEngine } from './game/Engine'
import { HUD } from './ui/HUD'
import { Toolbar } from './ui/Toolbar'
import { NPCDialogue } from './ui/NPCDialogue'
import { ParkAdvisor } from './ui/ParkAdvisor'
import { RideInspector } from './ui/RideInspector'
import { ShopConfig } from './ui/ShopConfig'
import { useUIStore } from './stores/uiStore'

const App: React.FC = () => {
  const canvasRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const [isReady, setIsReady] = useState(false)

  const selectedVisitorId = useUIStore(s => s.selectedVisitorId)
  const selectedRideId = useUIStore(s => s.selectedRideId)
  const selectedShopId = useUIStore(s => s.selectedShopId)

  useEffect(() => {
    if (!canvasRef.current) return

    let engine: GameEngine | null = null
    let app: PIXI.Application | null = null

    const init = async () => {
      app = new PIXI.Application()
      await app.init({
        resizeTo: canvasRef.current!,
        backgroundColor: 0x1a1a2e,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      })

      canvasRef.current!.appendChild(app.canvas)

      engine = new GameEngine(app)
      engineRef.current = engine
      engine.start()
      setIsReady(true)
    }

    init()

    return () => {
      engine?.destroy()
      app?.destroy(true)
    }
  }, [])

  return (
    <div className="w-full h-full relative overflow-hidden">
      {/* Game Canvas */}
      <div ref={canvasRef} className="w-full h-full" />

      {/* UI Overlay */}
      {isReady && (
        <>
          <HUD />
          <Toolbar />
          <ParkAdvisor />

          {/* Context-sensitive panels */}
          {selectedVisitorId && <NPCDialogue />}
          {selectedRideId && !selectedVisitorId && <RideInspector />}
          {selectedShopId && !selectedVisitorId && !selectedRideId && <ShopConfig />}

          {/* Welcome overlay for empty park */}
          <WelcomeHint />
        </>
      )}
    </div>
  )
}

const WelcomeHint: React.FC = () => {
  const rideCount = useUIStore(s => s.selectedTool) // Just to trigger re-render
  const rides = useGameStore(s => s.rides)
  const [dismissed, setDismissed] = useState(false)

  if (dismissed || rides.length > 0) return null

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-gray-900/95 backdrop-blur-md rounded-xl border border-gray-600/50 shadow-2xl px-6 py-4 max-w-lg text-center">
      <h2 className="text-lg font-bold text-white mb-2">Welcome to AI Theme Park!</h2>
      <p className="text-gray-300 text-sm mb-3">
        Build your dream amusement park with AI-powered visitors. Place rides and shops, then watch as Gemini-powered NPCs explore your park, form memories, and share their honest opinions.
      </p>
      <div className="flex items-center justify-center gap-4 text-xs text-gray-400 mb-3">
        <span>Drag to pan</span>
        <span className="text-gray-600">|</span>
        <span>Scroll to zoom</span>
        <span className="text-gray-600">|</span>
        <span>Click visitors to chat</span>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500 transition-colors"
      >
        Start Building
      </button>
    </div>
  )
}

// Need this import for WelcomeHint to access game store
import { useGameStore } from './stores/gameStore'

export default App
