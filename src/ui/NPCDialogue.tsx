import React, { useState, useEffect, useRef } from 'react'
import { useGameStore } from '../stores/gameStore'
import { useUIStore } from '../stores/uiStore'
import { streamNpcDialogue } from '../ai/GeminiClient'

export const NPCDialogue: React.FC = () => {
  const selectedVisitorId = useUIStore(s => s.selectedVisitorId)
  const selectVisitor = useUIStore(s => s.selectVisitor)
  const visitor = useGameStore(s => s.visitors.find(v => v.id === selectedVisitorId))

  const [dialogue, setDialogue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [playerInput, setPlayerInput] = useState('')
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'npc' | 'player'; text: string }>>([])
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selectedVisitorId && visitor) {
      // Auto-fetch initial dialogue
      fetchDialogue()
    }
    return () => {
      setDialogue('')
      setChatHistory([])
    }
  }, [selectedVisitorId])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory, dialogue])

  const fetchDialogue = async (message?: string) => {
    if (!selectedVisitorId || isLoading) return
    setIsLoading(true)
    setDialogue('')

    if (message) {
      setChatHistory(prev => [...prev, { role: 'player', text: message }])
    }

    let fullText = ''
    try {
      for await (const chunk of streamNpcDialogue(selectedVisitorId, message)) {
        fullText += chunk
        setDialogue(fullText)
      }
    } catch {
      fullText = "Hmm, I seem to have lost my train of thought..."
      setDialogue(fullText)
    }

    setChatHistory(prev => [...prev, { role: 'npc', text: fullText }])
    setDialogue('')
    setIsLoading(false)
  }

  const handleSend = () => {
    if (!playerInput.trim()) return
    const msg = playerInput.trim()
    setPlayerInput('')
    fetchDialogue(msg)
  }

  if (!visitor) return null

  const moodColor = visitor.happiness > 70 ? 'text-green-400' : visitor.happiness > 40 ? 'text-yellow-400' : 'text-red-400'
  const moodText = visitor.happiness > 70 ? 'Happy' : visitor.happiness > 40 ? 'Okay' : 'Unhappy'

  return (
    <div className="absolute right-2 bottom-4 z-20 w-96 bg-gray-900/95 backdrop-blur-md rounded-xl border border-gray-600/50 shadow-2xl dialogue-bubble overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-800/80 border-b border-gray-700/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
            {visitor.name.charAt(0)}
          </div>
          <div>
            <div className="font-medium text-white text-sm">{visitor.name}</div>
            <div className="text-xs text-gray-400">
              <span className={moodColor}>{moodText}</span>
              <span className="mx-1">-</span>
              <span>{visitor.personality.split(' ').slice(0, 4).join(' ')}</span>
            </div>
          </div>
        </div>
        <button
          onClick={() => selectVisitor(null)}
          className="text-gray-400 hover:text-white transition-colors text-lg px-1"
        >
          x
        </button>
      </div>

      {/* Stats bar */}
      <div className="flex gap-3 px-4 py-2 bg-gray-800/40 text-xs border-b border-gray-700/30">
        <StatBar label="Happy" value={visitor.happiness} color="#22c55e" />
        <StatBar label="Hunger" value={visitor.hunger} color="#f59e0b" />
        <StatBar label="Thirst" value={visitor.thirst} color="#3b82f6" />
        <StatBar label="Energy" value={visitor.energy} color="#a855f7" />
        <span className="text-yellow-400">${Math.round(visitor.money)}</span>
      </div>

      {/* Chat messages */}
      <div className="max-h-64 overflow-y-auto p-4 space-y-3">
        {chatHistory.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'player' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
              msg.role === 'player'
                ? 'bg-blue-600/80 text-white'
                : 'bg-gray-700/80 text-gray-100'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}

        {/* Streaming response */}
        {dialogue && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-lg px-3 py-2 text-sm bg-gray-700/80 text-gray-100">
              {dialogue}
              <span className="inline-block w-1.5 h-4 bg-gray-400 ml-0.5 animate-pulse" />
            </div>
          </div>
        )}

        {isLoading && !dialogue && (
          <div className="flex justify-start">
            <div className="rounded-lg px-3 py-2 text-sm bg-gray-700/80 text-gray-400">
              <span className="animate-pulse">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Memories summary */}
      {visitor.memories.length > 0 && (
        <div className="px-4 py-2 border-t border-gray-700/30">
          <div className="text-xs text-gray-500 mb-1">Recent memories ({visitor.memories.length})</div>
          <div className="text-xs text-gray-400 max-h-16 overflow-y-auto space-y-0.5">
            {visitor.memories.slice(-3).map((m, i) => (
              <div key={i} className={m.happiness_impact > 0 ? 'text-green-400' : m.happiness_impact < 0 ? 'text-red-400' : 'text-gray-400'}>
                {m.event}: {m.details.slice(0, 60)}...
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex items-center gap-2 p-3 border-t border-gray-700/50 bg-gray-800/40">
        <input
          type="text"
          value={playerInput}
          onChange={(e) => setPlayerInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={`Talk to ${visitor.name.split(' ')[0]}...`}
          className="flex-1 bg-gray-700/60 text-white text-sm px-3 py-2 rounded-lg border border-gray-600/50 focus:outline-none focus:border-blue-500 placeholder-gray-500"
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !playerInput.trim()}
          className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Ask
        </button>
      </div>
    </div>
  )
}

const StatBar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="flex items-center gap-1">
    <span className="text-gray-500">{label}</span>
    <div className="w-10 h-1.5 bg-gray-700 rounded-full overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: color }} />
    </div>
  </div>
)
