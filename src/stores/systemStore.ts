import { create } from 'zustand';
import type { SystemProfile } from '../models/types.js';

export interface SystemStoreState {
  systems: SystemProfile[];
  selectedSystemId: string | null;

  // Actions
  setSystems: (systems: SystemProfile[]) => void;
  addSystem: (system: SystemProfile) => void;
  updateSystem: (systemId: string, updates: Partial<SystemProfile>) => void;
  removeSystem: (systemId: string) => void;
  selectSystem: (systemId: string | null) => void;
  clearSystems: () => void;

  // Computed
  selectedSystem: () => SystemProfile | undefined;
  getSystemById: (systemId: string) => SystemProfile | undefined;
}

export const useSystemStore = create<SystemStoreState>((set, get) => ({
  systems: [],
  selectedSystemId: null,

  setSystems: (systems) => set({ systems }),

  addSystem: (system) =>
    set((state) => ({
      systems: [...state.systems, system],
    })),

  updateSystem: (systemId, updates) =>
    set((state) => ({
      systems: state.systems.map((s) =>
        s.system_id === systemId ? { ...s, ...updates } : s,
      ),
    })),

  removeSystem: (systemId) =>
    set((state) => ({
      systems: state.systems.filter((s) => s.system_id !== systemId),
      selectedSystemId:
        state.selectedSystemId === systemId ? null : state.selectedSystemId,
    })),

  selectSystem: (systemId) => set({ selectedSystemId: systemId }),

  clearSystems: () => set({ systems: [], selectedSystemId: null }),

  selectedSystem: () => {
    const { systems, selectedSystemId } = get();
    return systems.find((s) => s.system_id === selectedSystemId);
  },

  getSystemById: (systemId) => {
    return get().systems.find((s) => s.system_id === systemId);
  },
}));
