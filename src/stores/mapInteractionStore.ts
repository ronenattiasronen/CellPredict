import { create } from 'zustand';
import type {
  GeoPoint,
  GeoPolygon,
  GridPointResult,
  AnalysisStatistics,
  TargetPoint,
  AnalysisLayer,
} from '../models/types.js';

export type ClickMode = 'target' | 'deployment' | null;

let _targetCounter = 0;

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface MapInteractionState {
  // Map interaction mode
  clickMode: ClickMode;
  setClickMode: (mode: ClickMode) => void;

  // Target point — backward-compat (synced to active target)
  targetPoint: GeoPoint | null;
  setTargetPoint: (point: GeoPoint | null) => void;

  // Multiple target points
  targetPoints: TargetPoint[];
  activeTargetId: string | null;
  addTargetPoint: (point: GeoPoint) => string;
  updateTargetPoint: (id: string, point: GeoPoint) => void;
  removeTargetPoint: (id: string) => void;
  setActiveTargetId: (id: string | null) => void;

  // Deployment point(s) for the system
  deploymentPoint: GeoPoint | null;
  setDeploymentPoint: (point: GeoPoint | null) => void;

  // Drawn polygon
  polygon: GeoPolygon | null;
  setPolygon: (polygon: GeoPolygon | null) => void;

  // Drawing mode
  isDrawing: boolean;
  setIsDrawing: (drawing: boolean) => void;

  // Results for heatmap rendering — backward-compat (synced to active layer)
  heatmapResults: GridPointResult[];
  setHeatmapResults: (results: GridPointResult[]) => void;

  // Analysis layers
  layers: AnalysisLayer[];
  activeLayerId: string | null;
  addLayer: (layer: Omit<AnalysisLayer, 'id'>) => string;
  removeLayer: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;
  setActiveLayerId: (id: string | null) => void;
  clearAllLayers: () => void;

  // Selected grid point for inspection
  selectedGridPoint: GridPointResult | null;
  setSelectedGridPoint: (point: GridPointResult | null) => void;

  // Analysis statistics — backward-compat (synced to active layer)
  analysisStats: AnalysisStatistics | null;
  setAnalysisStats: (stats: AnalysisStatistics | null) => void;

  // Computation state
  isComputing: boolean;
  computeProgress: number; // 0-100
  setIsComputing: (computing: boolean) => void;
  setComputeProgress: (progress: number) => void;

  // Clear all
  clearAll: () => void;
}

export const useMapInteractionStore = create<MapInteractionState>((set, get) => ({
  clickMode: null,
  setClickMode: (mode) => set({ clickMode: mode }),

  // --- Target (backward-compat, synced to active) ---
  targetPoint: null,
  setTargetPoint: (point) => {
    if (point === null) {
      set({ targetPoint: null });
      return;
    }
    const state = get();
    if (state.activeTargetId) {
      const updated = state.targetPoints.map((t) =>
        t.id === state.activeTargetId
          ? { ...t, lat: point.lat, lng: point.lng }
          : t,
      );
      set({ targetPoint: point, targetPoints: updated });
    } else {
      _targetCounter++;
      const id = generateId('target');
      const label = `T${_targetCounter}`;
      set({
        targetPoint: point,
        targetPoints: [...state.targetPoints, { id, label, ...point }],
        activeTargetId: id,
      });
    }
  },

  // --- Multiple targets ---
  targetPoints: [],
  activeTargetId: null,

  addTargetPoint: (point) => {
    _targetCounter++;
    const id = generateId('target');
    const label = `T${_targetCounter}`;
    const newTarget: TargetPoint = { id, label, lat: point.lat, lng: point.lng };
    set((state) => ({
      targetPoints: [...state.targetPoints, newTarget],
      activeTargetId: id,
      targetPoint: { lat: point.lat, lng: point.lng },
    }));
    return id;
  },

  updateTargetPoint: (id, point) =>
    set((state) => {
      const updated = state.targetPoints.map((t) =>
        t.id === id ? { ...t, lat: point.lat, lng: point.lng } : t,
      );
      const isActive = state.activeTargetId === id;
      return {
        targetPoints: updated,
        ...(isActive ? { targetPoint: { lat: point.lat, lng: point.lng } } : {}),
      };
    }),

  removeTargetPoint: (id) =>
    set((state) => {
      const remaining = state.targetPoints.filter((t) => t.id !== id);
      let newActiveId = state.activeTargetId;
      let newTargetPoint = state.targetPoint;

      if (state.activeTargetId === id) {
        const fallback =
          remaining.length > 0 ? remaining[remaining.length - 1] : null;
        newActiveId = fallback?.id ?? null;
        newTargetPoint = fallback
          ? { lat: fallback.lat, lng: fallback.lng }
          : null;
      }

      return {
        targetPoints: remaining,
        activeTargetId: newActiveId,
        targetPoint: newTargetPoint,
      };
    }),

  setActiveTargetId: (id) =>
    set((state) => {
      const target = state.targetPoints.find((t) => t.id === id);
      return {
        activeTargetId: id,
        targetPoint: target ? { lat: target.lat, lng: target.lng } : null,
      };
    }),

  // --- Deployment ---
  deploymentPoint: null,
  setDeploymentPoint: (point) => set({ deploymentPoint: point }),

  // --- Polygon ---
  polygon: null,
  setPolygon: (polygon) => set({ polygon }),

  // --- Drawing ---
  isDrawing: false,
  setIsDrawing: (drawing) => set({ isDrawing: drawing }),

  // --- Heatmap results (backward-compat, synced to active layer) ---
  heatmapResults: [],
  setHeatmapResults: (results) => set({ heatmapResults: results }),

  // --- Layers ---
  layers: [],
  activeLayerId: null,

  addLayer: (layerInput) => {
    const id = generateId('layer');
    const layer: AnalysisLayer = { ...layerInput, id };
    set((state) => ({
      layers: [...state.layers, layer],
      activeLayerId: id,
      heatmapResults: layer.results,
      analysisStats: layer.stats,
    }));
    return id;
  },

  removeLayer: (id) =>
    set((state) => {
      const remaining = state.layers.filter((l) => l.id !== id);
      let newActiveId = state.activeLayerId;
      let newResults = state.heatmapResults;
      let newStats = state.analysisStats;

      if (state.activeLayerId === id) {
        const fallback =
          remaining.length > 0 ? remaining[remaining.length - 1] : null;
        newActiveId = fallback?.id ?? null;
        newResults = fallback?.results ?? [];
        newStats = fallback?.stats ?? null;
      }

      return {
        layers: remaining,
        activeLayerId: newActiveId,
        heatmapResults: newResults,
        analysisStats: newStats,
        selectedGridPoint: null,
      };
    }),

  toggleLayerVisibility: (id) =>
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id === id ? { ...l, visible: !l.visible } : l,
      ),
    })),

  setActiveLayerId: (id) =>
    set((state) => {
      const layer = state.layers.find((l) => l.id === id);
      return {
        activeLayerId: id,
        heatmapResults: layer?.results ?? [],
        analysisStats: layer?.stats ?? null,
        selectedGridPoint: null,
      };
    }),

  clearAllLayers: () =>
    set({
      layers: [],
      activeLayerId: null,
      heatmapResults: [],
      analysisStats: null,
      selectedGridPoint: null,
    }),

  // --- Selected grid point ---
  selectedGridPoint: null,
  setSelectedGridPoint: (point) => set({ selectedGridPoint: point }),

  // --- Analysis stats (backward-compat) ---
  analysisStats: null,
  setAnalysisStats: (stats) => set({ analysisStats: stats }),

  // --- Computation ---
  isComputing: false,
  computeProgress: 0,
  setIsComputing: (computing) => set({ isComputing: computing }),
  setComputeProgress: (progress) => set({ computeProgress: progress }),

  // --- Clear all ---
  clearAll: () => {
    _targetCounter = 0;
    set({
      clickMode: null,
      targetPoint: null,
      targetPoints: [],
      activeTargetId: null,
      deploymentPoint: null,
      polygon: null,
      isDrawing: false,
      heatmapResults: [],
      selectedGridPoint: null,
      analysisStats: null,
      layers: [],
      activeLayerId: null,
      isComputing: false,
      computeProgress: 0,
    });
  },
}));
