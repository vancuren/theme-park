import React, { useEffect, useRef, useCallback, useState } from 'react'
import { useGameStore } from '../stores/gameStore'
import { useUIStore } from '../stores/uiStore'
import { fetchNarratorCommentary, syncWorldState } from '../ai/GeminiClient'
import { serializeWorldState } from '../ai/WorldMemory'

export const ParkAdvisor: React.FC = () => {
  const showAdvisor = useUIStore(s => s.showAdvisor)
  const toggleAdvisor = useUIStore(s => s.toggleAdvisor)
  const messages = useGameStore(s => s.narratorMessages)
  const addMessage = useGameStore(s => s.addNarratorMessage)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [isFetching, setIsFetching] = useState(false)

  const syncAndFetch = useCallback(async () => {
    if (isFetching) return
    setIsFetching(true)

    try {
      const state = useGameStore.getState()

      // Sync world state to server
      await syncWorldState({
        worldState: serializeWorldState(state),
        visitors: state.visitors.map(v => ({
          id: v.id,
          name: v.name,
          personality: v.personality,
          traits: v.traits,
          happiness: v.happiness,
          hunger: v.hunger,
          thirst: v.thirst,
          energy: v.energy,
          nausea: v.nausea,
          money: v.money,
          state: v.state,
          memories: v.memories,
          ridesRidden: v.ridesRidden,
          shopsVisited: v.shopsVisited,
          timeInPark: v.timeInPark,
        })),
        timestamp: Date.now(),
      })

      // Fetch narrator commentary
      if (state.visitors.length > 0 || state.rides.length > 0) {
        const response = await fetchNarratorCommentary()
        if (response.commentary) {
          addMessage(response.commentary)
        }
      }
    } catch (err) {
      console.error('Narrator sync error:', err)
    } finally {
      setIsFetching(false)
    }
  }, [isFetching, addMessage])

  useEffect(() => {
    // Sync every 30 seconds
    intervalRef.current = setInterval(syncAndFetch, 30000)

    // Initial sync after 5 seconds
    const initialTimeout = setTimeout(syncAndFetch, 5000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      clearTimeout(initialTimeout)
    }
  }, [syncAndFetch])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={toggleAdvisor}
        className="absolute right-2 top-14 z-10 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-800/90 text-gray-200 hover:bg-gray-700 border border-gray-600/50 shadow-lg transition-colors"
      >
        {showAdvisor ? 'Hide' : 'Show'} Narrator
      </button>

      {showAdvisor && (
        <div className="absolute right-2 top-24 z-10 w-80 max-h-72 bg-gray-900/95 backdrop-blur-md rounded-xl border border-gray-600/50 shadow-2xl overflow-hidden">
          <div className="px-4 py-2.5 bg-gray-800/80 border-b border-gray-700/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-purple-400 text-sm">Park Narrator</span>
                {isFetching && (
                  <span className="text-xs text-gray-500 animate-pulse">thinking...</span>
                )}
              </div>
              <button
                onClick={syncAndFetch}
                disabled={isFetching}
                className="text-xs text-gray-400 hover:text-white transition-colors disabled:opacity-40"
              >
                refresh
              </button>
            </div>
          </div>

          <div className="p-3 max-h-52 overflow-y-auto space-y-2.5">
            {messages.length === 0 && (
              <div className="text-gray-500 text-sm italic">
                The narrator is observing your park... Build some rides and attract visitors to hear commentary.
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className="narrator-text">
                <p className="text-gray-200 text-sm leading-relaxed italic">
                  "{msg.text}"
                </p>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>
      )}
    </>
  )
}
