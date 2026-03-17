import { create } from 'zustand';
import type {
  GeoPoint,
  GeoPolygon,
  GridPointResult,
  AnalysisStatistics,
  TargetPoint,
  DeploymentPoint,
  AnalysisLayer,
  NamedPolygon,
} from '../models/types.js';

export type ClickMode = 'target' | 'deployment' | null;

let _targetCounter = 0;
let _deploymentCounter = 0;
let _polygonCounter = 0;

const POLYGON_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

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

  // Multiple deployment points
  deploymentPoints: DeploymentPoint[];
  activeDeploymentId: string | null;
  addDeploymentPoint: (point: GeoPoint) => string;
  updateDeploymentPoint: (id: string, point: GeoPoint) => void;
  removeDeploymentPoint: (id: string) => void;
  setActiveDeploymentId: (id: string | null) => void;

  // Visibility toggles
  toggleTargetVisibility: (id: string) => void;
  toggleDeploymentVisibility: (id: string) => void;

  // Drawn polygon (backward-compat: synced to active polygon)
  polygon: GeoPolygon | null;
  setPolygon: (polygon: GeoPolygon | null) => void;

  // Multiple polygons
  polygons: NamedPolygon[];
  activePolygonId: string | null;
  addPolygon: (polygon: GeoPolygon, name?: string) => string;
  removePolygon: (id: string) => void;
  renamePolygon: (id: string, name: string) => void;
  setActivePolygonId: (id: string | null) => void;
  togglePolygonVisibility: (id: string) => void;

  // Drawing mode
  isDrawing: boolean;
  setIsDrawing: (drawing: boolean) => void;

  // Results for heatmap rendering — derived from active layer via selectHeatmapResults()
  /** @deprecated Use selectHeatmapResults(state) selector instead */
  heatmapResults: GridPointResult[];
  /** @deprecated No longer needed — heatmapResults derived from active layer */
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

  // Pending fit-bounds request (lat/lng bounds box)
  pendingFitBounds: [[number, number], [number, number]] | null;
  setPendingFitBounds: (bounds: [[number, number], [number, number]] | null) => void;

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
        targetPoints: [...state.targetPoints, { id, label, ...point, visible: true }],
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
    const newTarget: TargetPoint = { id, label, lat: point.lat, lng: point.lng, visible: true };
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
  setDeploymentPoint: (point) => {
    if (point === null) {
      set({ deploymentPoint: null });
      return;
    }
    const state = get();
    if (state.activeDeploymentId) {
      // Update active deployment point
      const updated = state.deploymentPoints.map((d) =>
        d.id === state.activeDeploymentId
          ? { ...d, lat: point.lat, lng: point.lng }
          : d,
      );
      set({ deploymentPoint: point, deploymentPoints: updated });
    } else {
      // No active deployment — add a new one
      _deploymentCounter++;
      const id = generateId('deploy');
      const label = `D${_deploymentCounter}`;
      set({
        deploymentPoint: point,
        deploymentPoints: [
          ...state.deploymentPoints,
          { id, label, lat: point.lat, lng: point.lng, visible: true },
        ],
        activeDeploymentId: id,
      });
    }
  },

  // --- Multiple deployment points ---
  deploymentPoints: [],
  activeDeploymentId: null,

  addDeploymentPoint: (point) => {
    _deploymentCounter++;
    const id = generateId('deploy');
    const label = `D${_deploymentCounter}`;
    const newDp: DeploymentPoint = { id, label, lat: point.lat, lng: point.lng, visible: true };
    set((state) => ({
      deploymentPoints: [...state.deploymentPoints, newDp],
      activeDeploymentId: id,
      deploymentPoint: { lat: point.lat, lng: point.lng },
    }));
    return id;
  },

  updateDeploymentPoint: (id, point) =>
    set((state) => {
      const updated = state.deploymentPoints.map((d) =>
        d.id === id ? { ...d, lat: point.lat, lng: point.lng } : d,
      );
      const isActive = state.activeDeploymentId === id;
      return {
        deploymentPoints: updated,
        ...(isActive ? { deploymentPoint: { lat: point.lat, lng: point.lng } } : {}),
      };
    }),

  removeDeploymentPoint: (id) =>
    set((state) => {
      const remaining = state.deploymentPoints.filter((d) => d.id !== id);
      let newActiveId = state.activeDeploymentId;
      let newDeploymentPoint = state.deploymentPoint;

      if (state.activeDeploymentId === id) {
        const fallback =
          remaining.length > 0 ? remaining[remaining.length - 1] : null;
        newActiveId = fallback?.id ?? null;
        newDeploymentPoint = fallback
          ? { lat: fallback.lat, lng: fallback.lng }
          : null;
      }

      return {
        deploymentPoints: remaining,
        activeDeploymentId: newActiveId,
        deploymentPoint: newDeploymentPoint,
      };
    }),

  setActiveDeploymentId: (id) =>
    set((state) => {
      const dp = state.deploymentPoints.find((d) => d.id === id);
      return {
        activeDeploymentId: id,
        deploymentPoint: dp ? { lat: dp.lat, lng: dp.lng } : null,
      };
    }),

  // --- Visibility toggles ---
  toggleTargetVisibility: (id) =>
    set((state) => ({
      targetPoints: state.targetPoints.map((t) =>
        t.id === id ? { ...t, visible: !t.visible } : t,
      ),
    })),

  toggleDeploymentVisibility: (id) =>
    set((state) => ({
      deploymentPoints: state.deploymentPoints.map((d) =>
        d.id === id ? { ...d, visible: !d.visible } : d,
      ),
    })),

  togglePolygonVisibility: (id) =>
    set((state) => ({
      polygons: state.polygons.map((p) =>
        p.id === id ? { ...p, visible: !p.visible } : p,
      ),
    })),

  // --- Polygon (backward-compat: synced to active polygon) ---
  polygon: null,
  setPolygon: (polygon) => {
    if (polygon === null) {
      set({ polygon: null, activePolygonId: null });
      return;
    }
    const state = get();
    if (state.activePolygonId) {
      // Update the active polygon's GeoPolygon
      const updated = state.polygons.map((p) =>
        p.id === state.activePolygonId ? { ...p, polygon } : p,
      );
      set({ polygon, polygons: updated });
    } else {
      // No active polygon — create one
      _polygonCounter++;
      const id = generateId('polygon');
      const name = `Area ${_polygonCounter}`;
      const color = POLYGON_COLORS[(_polygonCounter - 1) % POLYGON_COLORS.length];
      const newPolygon: NamedPolygon = { id, name, polygon, color, visible: true };
      set({
        polygon,
        polygons: [...state.polygons, newPolygon],
        activePolygonId: id,
      });
    }
  },

  // --- Multiple polygons ---
  polygons: [],
  activePolygonId: null,

  addPolygon: (polygon, name?) => {
    _polygonCounter++;
    const id = generateId('polygon');
    const autoName = name ?? `Area ${_polygonCounter}`;
    const color = POLYGON_COLORS[(_polygonCounter - 1) % POLYGON_COLORS.length];
    const newPolygon: NamedPolygon = { id, name: autoName, polygon, color, visible: true };
    set((state) => ({
      polygons: [...state.polygons, newPolygon],
      activePolygonId: id,
      polygon, // backward-compat: sync to active
    }));
    return id;
  },

  removePolygon: (id) =>
    set((state) => {
      const remaining = state.polygons.filter((p) => p.id !== id);
      let newActiveId = state.activePolygonId;
      let newPolygon = state.polygon;

      if (state.activePolygonId === id) {
        const fallback =
          remaining.length > 0 ? remaining[remaining.length - 1] : null;
        newActiveId = fallback?.id ?? null;
        newPolygon = fallback?.polygon ?? null;
      }

      return {
        polygons: remaining,
        activePolygonId: newActiveId,
        polygon: newPolygon,
      };
    }),

  renamePolygon: (id, name) =>
    set((state) => ({
      polygons: state.polygons.map((p) =>
        p.id === id ? { ...p, name } : p,
      ),
    })),

  setActivePolygonId: (id) =>
    set((state) => {
      const poly = state.polygons.find((p) => p.id === id);
      return {
        activePolygonId: id,
        polygon: poly?.polygon ?? null,
      };
    }),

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
      analysisStats: layer.stats,
    }));
    return id;
  },

  removeLayer: (id) =>
    set((state) => {
      const remaining = state.layers.filter((l) => l.id !== id);
      let newActiveId = state.activeLayerId;
      let newStats = state.analysisStats;

      if (state.activeLayerId === id) {
        const fallback =
          remaining.length > 0 ? remaining[remaining.length - 1] : null;
        newActiveId = fallback?.id ?? null;
        newStats = fallback?.stats ?? null;
      }

      return {
        layers: remaining,
        activeLayerId: newActiveId,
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
        analysisStats: layer?.stats ?? null,
        selectedGridPoint: null,
      };
    }),

  clearAllLayers: () =>
    set({
      layers: [],
      activeLayerId: null,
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

  // --- Pending fit-bounds ---
  pendingFitBounds: null,
  setPendingFitBounds: (bounds) => set({ pendingFitBounds: bounds }),

  // --- Clear all ---
  clearAll: () => {
    _targetCounter = 0;
    _deploymentCounter = 0;
    _polygonCounter = 0;
    set({
      clickMode: null,
      targetPoint: null,
      targetPoints: [],
      activeTargetId: null,
      deploymentPoint: null,
      deploymentPoints: [],
      activeDeploymentId: null,
      polygon: null,
      polygons: [],
      activePolygonId: null,
      isDrawing: false,
      selectedGridPoint: null,
      analysisStats: null,
      layers: [],
      activeLayerId: null,
      isComputing: false,
      computeProgress: 0,
      pendingFitBounds: null,
    });
  },
}));

/**
 * Derived selector: get heatmap results from the active layer.
 * Use this instead of s.heatmapResults to avoid memory duplication in state.
 */
export function selectHeatmapResults(state: MapInteractionState): GridPointResult[] {
  if (!state.activeLayerId) return [];
  const activeLayer = state.layers.find((l) => l.id === state.activeLayerId);
  return activeLayer?.results ?? [];
}

/**
 * Derived selector: get analysis stats from the active layer.
 */
export function selectAnalysisStats(state: MapInteractionState): AnalysisStatistics | null {
  if (!state.activeLayerId) return null;
  const activeLayer = state.layers.find((l) => l.id === state.activeLayerId);
  return activeLayer?.stats ?? null;
}
