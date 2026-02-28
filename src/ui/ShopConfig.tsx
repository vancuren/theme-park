import React from 'react'
import { useGameStore, SHOP_DEFINITIONS } from '../stores/gameStore'
import { useUIStore } from '../stores/uiStore'

export const ShopConfig: React.FC = () => {
  const selectedShopId = useUIStore(s => s.selectedShopId)
  const selectShop = useUIStore(s => s.selectShop)
  const shop = useGameStore(s => s.shops.find(sh => sh.id === selectedShopId))
  const updateShop = useGameStore(s => s.updateShop)

  if (!shop) return null

  const def = SHOP_DEFINITIONS[shop.type]

  return (
    <div className="absolute right-2 bottom-4 z-20 w-80 bg-gray-900/95 backdrop-blur-md rounded-xl border border-gray-600/50 shadow-2xl dialogue-bubble overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-800/80 border-b border-gray-700/50">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: def.color }} />
          <span className="font-medium text-white">{def.name}</span>
        </div>
        <button onClick={() => selectShop(null)} className="text-gray-400 hover:text-white">x</button>
      </div>

      <div className="p-4 space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <div className="text-gray-400">Total Sales</div>
            <div className="text-blue-400 font-medium">{shop.totalSales}</div>
          </div>
          <div>
            <div className="text-gray-400">Revenue</div>
            <div className="text-yellow-400 font-medium">${Math.round(shop.revenue)}</div>
          </div>
        </div>

        {/* Price slider */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">Price</span>
            <span className="text-yellow-400">${shop.price}</span>
          </div>
          <input
            type="range"
            min={1}
            max={20}
            value={shop.price}
            onChange={(e) => updateShop(shop.id, { price: parseInt(e.target.value) })}
            className="w-full accent-yellow-500"
          />
        </div>

        {/* Salt slider */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">Salt Level</span>
            <span className="text-orange-400">{shop.salt}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={shop.salt}
            onChange={(e) => updateShop(shop.id, { salt: parseInt(e.target.value) })}
            className="w-full accent-orange-500"
          />
          <div className="text-xs text-gray-500 mt-0.5">
            {shop.salt > 70 ? 'Very salty! Visitors will get thirsty.' : shop.salt < 30 ? 'Bland — visitors may not enjoy it.' : 'Well balanced.'}
          </div>
        </div>

        {/* Sugar slider */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">Sugar Level</span>
            <span className="text-pink-400">{shop.sugar}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={shop.sugar}
            onChange={(e) => updateShop(shop.id, { sugar: parseInt(e.target.value) })}
            className="w-full accent-pink-500"
          />
          <div className="text-xs text-gray-500 mt-0.5">
            {shop.sugar > 70 ? 'Very sweet! Kids love it, adults may complain.' : shop.sugar < 30 ? 'Not sweet enough for most.' : 'Just right.'}
          </div>
        </div>

        {/* Caffeine slider */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">Caffeine Level</span>
            <span className="text-cyan-400">{shop.caffeine}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={shop.caffeine}
            onChange={(e) => updateShop(shop.id, { caffeine: parseInt(e.target.value) })}
            className="w-full accent-cyan-500"
          />
          <div className="text-xs text-gray-500 mt-0.5">
            {shop.caffeine > 70 ? 'Buzzing! Visitors will be energetic but may feel jittery.' : shop.caffeine < 20 ? 'Decaf — visitors stay calm.' : 'Moderate caffeine kick.'}
          </div>
        </div>
      </div>
    </div>
  )
}
