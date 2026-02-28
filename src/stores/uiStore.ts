import { create } from 'zustand'
import type { RideType, ShopType, StaffType } from './gameStore'

export type ToolCategory = 'none' | 'ride' | 'shop' | 'path' | 'staff' | 'demolish'

export interface UIState {
  selectedTool: ToolCategory
  selectedRideType: RideType | null
  selectedShopType: ShopType | null
  selectedStaffType: StaffType | null
  selectedVisitorId: string | null
  selectedRideId: string | null
  selectedShopId: string | null
  showAdvisor: boolean
  hoverTile: { x: number; y: number } | null

  setTool: (tool: ToolCategory) => void
  selectRideType: (type: RideType) => void
  selectShopType: (type: ShopType) => void
  selectStaffType: (type: StaffType) => void
  selectVisitor: (id: string | null) => void
  selectRide: (id: string | null) => void
  selectShop: (id: string | null) => void
  setHoverTile: (tile: { x: number; y: number } | null) => void
  toggleAdvisor: () => void
  clearSelection: () => void
}

export const useUIStore = create<UIState>((set) => ({
  selectedTool: 'none',
  selectedRideType: null,
  selectedShopType: null,
  selectedStaffType: null,
  selectedVisitorId: null,
  selectedRideId: null,
  selectedShopId: null,
  showAdvisor: true,
  hoverTile: null,

  setTool: (tool) => set({
    selectedTool: tool,
    selectedRideType: null,
    selectedShopType: null,
    selectedStaffType: null,
    selectedVisitorId: null,
    selectedRideId: null,
    selectedShopId: null,
  }),

  selectRideType: (type) => set({ selectedTool: 'ride', selectedRideType: type }),
  selectShopType: (type) => set({ selectedTool: 'shop', selectedShopType: type }),
  selectStaffType: (type) => set({ selectedTool: 'staff', selectedStaffType: type }),
  selectVisitor: (id) => set({ selectedVisitorId: id, selectedTool: 'none' }),
  selectRide: (id) => set({ selectedRideId: id, selectedTool: 'none' }),
  selectShop: (id) => set({ selectedShopId: id, selectedTool: 'none' }),
  setHoverTile: (tile) => set({ hoverTile: tile }),
  toggleAdvisor: () => set(s => ({ showAdvisor: !s.showAdvisor })),
  clearSelection: () => set({
    selectedTool: 'none',
    selectedRideType: null,
    selectedShopType: null,
    selectedStaffType: null,
    selectedVisitorId: null,
    selectedRideId: null,
    selectedShopId: null,
  }),
}))
