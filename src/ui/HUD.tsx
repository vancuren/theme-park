import React from 'react'
import { useGameStore } from '../stores/gameStore'

export const HUD: React.FC = () => {
  const money = useGameStore(s => s.money)
  const parkRating = useGameStore(s => s.parkRating)
  const visitorCount = useGameStore(s => s.visitors.length)
  const totalVisitors = useGameStore(s => s.totalVisitors)
  const dayNumber = useGameStore(s => s.dayNumber)
  const gameSpeed = useGameStore(s => s.gameSpeed)
  const setGameSpeed = useGameStore(s => s.setGameSpeed)
  const rideCount = useGameStore(s => s.rides.length)
  const shopCount = useGameStore(s => s.shops.length)

  return (
    <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-2 bg-gradient-to-b from-gray-900/95 to-gray-900/80 backdrop-blur-sm border-b border-gray-700/50 text-sm">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-1.5">
          <span className="text-yellow-400 text-lg">$</span>
          <span className="font-bold text-yellow-300 text-lg">{Math.round(money).toLocaleString()}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-green-400">Rating:</span>
          <div className="w-20 h-2.5 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${parkRating}%`,
                backgroundColor: parkRating > 70 ? '#22c55e' : parkRating > 40 ? '#eab308' : '#ef4444',
              }}
            />
          </div>
          <span className="text-gray-300">{parkRating}%</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-blue-400">Visitors:</span>
          <span className="text-white font-medium">{visitorCount}</span>
          <span className="text-gray-500">({totalVisitors} total)</span>
        </div>

        <div className="flex items-center gap-1.5 text-gray-400">
          <span>Day {dayNumber}</span>
          <span className="text-gray-600">|</span>
          <span>{rideCount} rides</span>
          <span className="text-gray-600">|</span>
          <span>{shopCount} shops</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-gray-400 text-xs mr-1">Speed:</span>
        {[0, 1, 2, 3].map(speed => (
          <button
            key={speed}
            onClick={() => setGameSpeed(speed)}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              gameSpeed === speed
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {speed === 0 ? 'II' : speed === 1 ? '>' : speed === 2 ? '>>' : '>>>'}
          </button>
        ))}
      </div>
    </div>
  )
}
