import React, { useState } from 'react'
import { useUIStore } from '../stores/uiStore'
import { useGameStore, RIDE_DEFINITIONS, SHOP_DEFINITIONS } from '../stores/gameStore'
import type { RideType, ShopType, StaffType } from '../stores/gameStore'

const STAFF_INFO: Record<StaffType, { name: string; cost: number; color: string; desc: string }> = {
  mechanic: { name: 'Mechanic', cost: 200, color: '#f97316', desc: 'Repairs rides' },
  entertainer: { name: 'Entertainer', cost: 200, color: '#ec4899', desc: 'Boosts mood' },
  janitor: { name: 'Janitor', cost: 200, color: '#22c55e', desc: 'Cleans paths' },
  security: { name: 'Security', cost: 200, color: '#3b82f6', desc: 'Prevents trouble' },
}

export const Toolbar: React.FC = () => {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null)
  const selectedTool = useUIStore(s => s.selectedTool)
  const setTool = useUIStore(s => s.setTool)
  const selectRideType = useUIStore(s => s.selectRideType)
  const selectShopType = useUIStore(s => s.selectShopType)
  const selectStaffType = useUIStore(s => s.selectStaffType)
  const clearSelection = useUIStore(s => s.clearSelection)
  const money = useGameStore(s => s.money)

  const categories = [
    { id: 'ride' as const, label: 'Rides', icon: '🎢' },
    { id: 'shop' as const, label: 'Shops', icon: '🏪' },
    { id: 'path' as const, label: 'Paths', icon: '🛤' },
    { id: 'staff' as const, label: 'Staff', icon: '👷' },
  ]

  return (
    <div className="absolute left-2 top-14 z-10 flex flex-col gap-1.5">
      {categories.map(cat => (
        <div key={cat.id} className="relative">
          <button
            onClick={() => {
              if (cat.id === 'path') {
                setTool('path')
                setExpandedCategory(null)
              } else if (expandedCategory === cat.id) {
                setExpandedCategory(null)
                clearSelection()
              } else {
                setExpandedCategory(cat.id)
              }
            }}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all shadow-lg ${
              selectedTool === cat.id
                ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                : 'bg-gray-800/90 text-gray-200 hover:bg-gray-700 border border-gray-600/50'
            }`}
          >
            <span className="mr-1.5">{cat.icon}</span>
            {cat.label}
          </button>

          {/* Expanded submenu */}
          {expandedCategory === cat.id && cat.id === 'ride' && (
            <div className="absolute left-full ml-2 top-0 bg-gray-800/95 backdrop-blur rounded-lg border border-gray-600/50 shadow-xl p-2 min-w-[200px]">
              {(Object.entries(RIDE_DEFINITIONS) as [RideType, typeof RIDE_DEFINITIONS[RideType]][]).map(([type, def]) => (
                <button
                  key={type}
                  onClick={() => { selectRideType(type); setExpandedCategory(null) }}
                  disabled={money < def.cost}
                  className={`w-full text-left px-3 py-2 rounded text-sm hover:bg-gray-700 transition-colors flex justify-between items-center ${
                    money < def.cost ? 'opacity-40 cursor-not-allowed' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: def.color }} />
                    <span>{def.name}</span>
                  </div>
                  <span className="text-yellow-400 text-xs">${def.cost.toLocaleString()}</span>
                </button>
              ))}
            </div>
          )}

          {expandedCategory === cat.id && cat.id === 'shop' && (
            <div className="absolute left-full ml-2 top-0 bg-gray-800/95 backdrop-blur rounded-lg border border-gray-600/50 shadow-xl p-2 min-w-[200px]">
              {(Object.entries(SHOP_DEFINITIONS) as [ShopType, typeof SHOP_DEFINITIONS[ShopType]][]).map(([type, def]) => (
                <button
                  key={type}
                  onClick={() => { selectShopType(type); setExpandedCategory(null) }}
                  disabled={money < def.cost}
                  className={`w-full text-left px-3 py-2 rounded text-sm hover:bg-gray-700 transition-colors flex justify-between items-center ${
                    money < def.cost ? 'opacity-40 cursor-not-allowed' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: def.color }} />
                    <span>{def.name}</span>
                  </div>
                  <span className="text-yellow-400 text-xs">${def.cost.toLocaleString()}</span>
                </button>
              ))}
            </div>
          )}

          {expandedCategory === cat.id && cat.id === 'staff' && (
            <div className="absolute left-full ml-2 top-0 bg-gray-800/95 backdrop-blur rounded-lg border border-gray-600/50 shadow-xl p-2 min-w-[200px]">
              {(Object.entries(STAFF_INFO) as [StaffType, typeof STAFF_INFO[StaffType]][]).map(([type, info]) => (
                <button
                  key={type}
                  onClick={() => { selectStaffType(type); setExpandedCategory(null) }}
                  disabled={money < info.cost}
                  className={`w-full text-left px-3 py-2 rounded text-sm hover:bg-gray-700 transition-colors ${
                    money < info.cost ? 'opacity-40 cursor-not-allowed' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: info.color }} />
                    <div>
                      <div>{info.name}</div>
                      <div className="text-xs text-gray-400">{info.desc} - ${info.cost}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Cancel button when tool is active */}
      {selectedTool !== 'none' && (
        <button
          onClick={clearSelection}
          className="px-3 py-2 rounded-lg text-sm font-medium bg-red-900/80 text-red-200 hover:bg-red-800 border border-red-700/50 transition-all shadow-lg"
        >
          Cancel
        </button>
      )}
    </div>
  )
}
