import { create } from 'zustand';

export interface TerrainStoreState {
  /** Whether terrain diffraction is included in calculations (default true) */
  terrainEnabled: boolean;
  /** Whether to show terrain contour overlay on map (future feature) */
  showTerrainOverlay: boolean;
  /** Number of cached terrain tiles in IndexedDB */
  cachedTileCount: number;

  // Actions
  setTerrainEnabled: (enabled: boolean) => void;
  setShowTerrainOverlay: (show: boolean) => void;
  setCachedTileCount: (count: number) => void;
}

export const useTerrainStore = create<TerrainStoreState>((set) => ({
  terrainEnabled: true,
  showTerrainOverlay: false,
  cachedTileCount: 0,

  setTerrainEnabled: (enabled) => set({ terrainEnabled: enabled }),
  setShowTerrainOverlay: (show) => set({ showTerrainOverlay: show }),
  setCachedTileCount: (count) => set({ cachedTileCount: count }),
}));
