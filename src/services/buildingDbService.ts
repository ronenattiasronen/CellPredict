// ============================================================
// Building DB Service — Spatial queries on persistent IndexedDB
// ============================================================
// Provides tile-based spatial indexing and querying for buildings
// stored persistently in IndexedDB.

import { buildingTileStorage } from './storageService.js';
import type { Building } from '../models/types.js';

const TILE_SIZE = 0.1; // degrees

/** Format a tile key from lat/lng coordinates */
export function formatTileKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)}_${lng.toFixed(2)}`;
}

/** Convert a bounding box to a list of tile keys that overlap it */
export function getTileKeysForBounds(bounds: {
  south: number;
  west: number;
  north: number;
  east: number;
}): string[] {
  const keys: string[] = [];
  const startLat = Math.floor(bounds.south / TILE_SIZE) * TILE_SIZE;
  const endLat = Math.floor(bounds.north / TILE_SIZE) * TILE_SIZE;
  const startLng = Math.floor(bounds.west / TILE_SIZE) * TILE_SIZE;
  const endLng = Math.floor(bounds.east / TILE_SIZE) * TILE_SIZE;

  for (let lat = startLat; lat <= endLat; lat += TILE_SIZE) {
    for (let lng = startLng; lng <= endLng; lng += TILE_SIZE) {
      keys.push(formatTileKey(lat, lng));
    }
  }
  return keys;
}

function getBuildingCentroid(building: Building): { lat: number; lng: number } | null {
  const coords = building.polygon;
  if (!coords || coords.length === 0) return null;
  let sumLng = 0;
  let sumLat = 0;
  for (const [lng, lat] of coords) {
    sumLng += lng;
    sumLat += lat;
  }
  return { lat: sumLat / coords.length, lng: sumLng / coords.length };
}

/** Get all buildings in a bounding box from IndexedDB */
export async function getBuildingsInBounds(bounds: {
  south: number;
  west: number;
  north: number;
  east: number;
}): Promise<Building[]> {
  const tileKeys = getTileKeysForBounds(bounds);
  const tiles = await buildingTileStorage.getByKeys(tileKeys);

  // Flatten and filter to exact bounds
  const buildings: Building[] = [];
  for (const tile of tiles) {
    for (const b of tile.buildings) {
      // Check if building centroid is within bounds (approximate)
      const centroid = getBuildingCentroid(b);
      if (
        centroid &&
        centroid.lat >= bounds.south &&
        centroid.lat <= bounds.north &&
        centroid.lng >= bounds.west &&
        centroid.lng <= bounds.east
      ) {
        buildings.push(b);
      }
    }
  }
  return buildings;
}

/** Check how many tiles are already cached */
export async function getCachedTileCount(): Promise<number> {
  const all = await buildingTileStorage.getAll();
  return all.length;
}
