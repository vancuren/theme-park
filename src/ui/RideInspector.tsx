import React from 'react'
import { useGameStore, RIDE_DEFINITIONS } from '../stores/gameStore'
import { useUIStore } from '../stores/uiStore'

export const RideInspector: React.FC = () => {
  const selectedRideId = useUIStore(s => s.selectedRideId)
  const selectRide = useUIStore(s => s.selectRide)
  const ride = useGameStore(s => s.rides.find(r => r.id === selectedRideId))

  if (!ride) return null

  const def = RIDE_DEFINITIONS[ride.type]

  return (
    <div className="absolute right-2 bottom-4 z-20 w-72 bg-gray-900/95 backdrop-blur-md rounded-xl border border-gray-600/50 shadow-2xl dialogue-bubble overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-800/80 border-b border-gray-700/50">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: def.color }} />
          <span className="font-medium text-white">{def.name}</span>
        </div>
        <button onClick={() => selectRide(null)} className="text-gray-400 hover:text-white">x</button>
      </div>

      <div className="p-4 space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-2">
          <StatRow label="Condition" value={`${Math.round(ride.condition)}%`} color={ride.condition > 50 ? '#22c55e' : '#ef4444'} />
          <StatRow label="Status" value={ride.isOperating ? 'OPEN' : 'CLOSED'} color={ride.isOperating ? '#22c55e' : '#ef4444'} />
          <StatRow label="Queue" value={`${ride.queue.length} visitors`} color="#60a5fa" />
          <StatRow label="Riding" value={`${ride.riders.length}/${def.capacity}`} color="#a855f7" />
          <StatRow label="Ticket" value={`$${ride.ticketPrice}`} color="#fbbf24" />
          <StatRow label="Total Riders" value={`${ride.totalRiders}`} color="#60a5fa" />
        </div>

        <div className="border-t border-gray-700/50 pt-2">
          <div className="text-gray-400 text-xs mb-1">Ratings</div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>Excitement: <span className="text-green-400">{def.excitement}/10</span></div>
            <div>Intensity: <span className="text-yellow-400">{def.intensity}/10</span></div>
            <div>Nausea: <span className="text-red-400">{def.nausea}/10</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}

const StatRow: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
  <div>
    <div className="text-gray-400 text-xs">{label}</div>
    <div className="font-medium" style={{ color }}>{value}</div>
  </div>
)
