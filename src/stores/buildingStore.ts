import { create } from 'zustand';
import type { Building, BuildingMaterial } from '../models/types.js';

function generateId(): string {
  return `bld-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface BuildingStoreState {
  buildings: Building[];
  showBuildings: boolean;
  /** True when the user is drawing a building polygon on the map */
  isDrawingBuilding: boolean;
  /** Currently selected building for highlight/fly-to */
  selectedBuildingId: string | null;

  // Actions
  addBuilding: (building: Omit<Building, 'id'>) => string;
  addBuildings: (buildings: Omit<Building, 'id'>[]) => void;
  removeBuilding: (id: string) => void;
  clearBuildings: () => void;
  setShowBuildings: (show: boolean) => void;
  setIsDrawingBuilding: (drawing: boolean) => void;
  setSelectedBuildingId: (id: string | null) => void;

  /**
   * Load buildings from a GeoJSON FeatureCollection.
   * Extracts polygon coordinates, height from properties.
   */
  loadFromGeoJSON: (geojson: GeoJSON.FeatureCollection) => number;
}

/** Extract height from various OSM/GeoJSON property naming conventions */
function extractHeight(props: Record<string, unknown>): number {
  // Direct height property (in meters)
  if (typeof props['height'] === 'number') return props['height'];
  if (typeof props['height'] === 'string') {
    const parsed = parseFloat(props['height']);
    if (!isNaN(parsed)) return parsed;
  }

  // building:levels → approximate 3m per floor
  const levels = props['building:levels'] ?? props['levels'] ?? props['floors'];
  if (typeof levels === 'number') return levels * 3;
  if (typeof levels === 'string') {
    const parsed = parseInt(levels, 10);
    if (!isNaN(parsed)) return parsed * 3;
  }

  // Default: 12m (~4 floors) when no height data
  return 12;
}

/** Extract material from GeoJSON properties */
function extractMaterial(props: Record<string, unknown>): BuildingMaterial {
  const mat = String(props['building:material'] ?? props['material'] ?? '').toLowerCase();
  if (mat.includes('concrete') || mat.includes('brick')) return 'concrete';
  if (mat.includes('glass')) return 'glass';
  if (mat.includes('wood')) return 'wood';
  return 'mixed';
}

export const useBuildingStore = create<BuildingStoreState>((set) => ({
  buildings: [],
  showBuildings: true,
  isDrawingBuilding: false,
  selectedBuildingId: null,

  addBuilding: (building) => {
    const id = generateId();
    set((state) => ({
      buildings: [...state.buildings, { ...building, id }],
    }));
    return id;
  },

  addBuildings: (newBuildings) => {
    const withIds = newBuildings.map((b) => ({ ...b, id: generateId() }));
    set((state) => ({
      buildings: [...state.buildings, ...withIds],
    }));
  },

  removeBuilding: (id) =>
    set((state) => ({
      buildings: state.buildings.filter((b) => b.id !== id),
    })),

  clearBuildings: () => set({ buildings: [], selectedBuildingId: null }),

  setShowBuildings: (show) => set({ showBuildings: show }),

  setIsDrawingBuilding: (drawing) => set({ isDrawingBuilding: drawing }),

  setSelectedBuildingId: (id) => set({ selectedBuildingId: id }),

  loadFromGeoJSON: (geojson) => {
    const newBuildings: Omit<Building, 'id'>[] = [];

    for (const feature of geojson.features) {
      if (!feature.geometry) continue;
      const geom = feature.geometry;
      const props = (feature.properties ?? {}) as Record<string, unknown>;

      let rings: number[][] | null = null;

      if (geom.type === 'Polygon') {
        // Take outer ring
        rings = (geom as GeoJSON.Polygon).coordinates[0];
      } else if (geom.type === 'MultiPolygon') {
        // Take first polygon's outer ring
        rings = (geom as GeoJSON.MultiPolygon).coordinates[0]?.[0] ?? null;
      }

      if (!rings || rings.length < 3) continue;

      newBuildings.push({
        polygon: rings,
        height_m: extractHeight(props),
        floors: typeof props['building:levels'] === 'number'
          ? props['building:levels'] as number
          : undefined,
        material: extractMaterial(props),
        name: String(props['name'] ?? props['addr:street'] ?? ''),
      });
    }

    if (newBuildings.length > 0) {
      const withIds = newBuildings.map((b) => ({ ...b, id: generateId() }));
      set((state) => ({
        buildings: [...state.buildings, ...withIds],
      }));
    }

    return newBuildings.length;
  },
}));
