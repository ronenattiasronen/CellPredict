// ============================================================
// Building DB Service — Spatial queries on persistent IndexedDB
// ============================================================
// Provides tile-based spatial indexing and querying for buildings
// stored persistently in IndexedDB.

import { buildingTileStorage, importMetadataStorage } from './storageService.js';
import type { Building } from '../models/types.js';

export const TILE_SIZE = 0.1; // degrees

/** Format a tile key from lat/lng coordinates */
export function formatTileKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)}_${lng.toFixed(2)}`;
}

/**
 * Snap a coordinate to the aligned tile grid (floor to nearest 0.1°).
 * Multiplies by 10 first (exact integer multiply) then floors, avoiding
 * division by 0.1 which is not exact in IEEE 754 binary64.
 * e.g. alignToTileGrid(29.45) → 29.4, alignToTileGrid(32.09) → 32.0
 */
export function alignToTileGrid(value: number): number {
  return Math.floor(value * 10) / 10;
}

/** Convert a bounding box to a list of tile keys that overlap it */
export function getTileKeysForBounds(bounds: {
  south: number;
  west: number;
  north: number;
  east: number;
}): string[] {
  const keys: string[] = [];
  const startLat = alignToTileGrid(bounds.south);
  const endLat = alignToTileGrid(bounds.north);
  const startLng = alignToTileGrid(bounds.west);
  const endLng = alignToTileGrid(bounds.east);

  for (let lat = startLat; lat <= endLat + 0.001; lat = Math.round((lat + TILE_SIZE) * 10) / 10) {
    for (let lng = startLng; lng <= endLng + 0.001; lng = Math.round((lng + TILE_SIZE) * 10) / 10) {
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

// --- Migration: one-time re-keying of unaligned tiles ---

/** Check if a tile key is aligned to the 0.1-degree grid */
function isTileKeyAligned(tileKey: string): boolean {
  const [latStr, lngStr] = tileKey.split('_');
  const lat = parseFloat(latStr);
  const lng = parseFloat(lngStr);
  const alignedLat = alignToTileGrid(lat);
  const alignedLng = alignToTileGrid(lng);
  // Check if the key matches what alignToTileGrid would produce
  return Math.abs(lat - alignedLat) < 0.001 && Math.abs(lng - alignedLng) < 0.001;
}

// In-memory flag: skip migration check after first successful check
let migrationChecked = false;

/**
 * Automatically migrate tiles with non-aligned keys to aligned keys.
 * Processes one old tile at a time to limit memory usage.
 * Safe to call multiple times — no-ops if already aligned.
 */
export async function migrateUnalignedTiles(): Promise<{ migrated: boolean; tilesProcessed: number }> {
  const allKeys = await buildingTileStorage.getAllKeys();
  if (allKeys.length === 0) {
    migrationChecked = true;
    return { migrated: false, tilesProcessed: 0 };
  }

  const unalignedKeys = allKeys.filter((k) => !isTileKeyAligned(k));
  if (unalignedKeys.length === 0) {
    migrationChecked = true;
    return { migrated: false, tilesProcessed: 0 };
  }

  console.log(`[BuildingDB] Migrating ${unalignedKeys.length} unaligned tiles to aligned grid...`);

  let tilesProcessed = 0;

  for (const oldKey of unalignedKeys) {
    const oldTile = await buildingTileStorage.get(oldKey);
    if (!oldTile) continue;

    // Distribute buildings from this tile to aligned tile(s)
    const buckets = new Map<string, Building[]>();
    for (const building of oldTile.buildings) {
      const centroid = getBuildingCentroid(building);
      if (!centroid) continue;
      const newKey = formatTileKey(
        alignToTileGrid(centroid.lat),
        alignToTileGrid(centroid.lng),
      );
      if (!buckets.has(newKey)) buckets.set(newKey, []);
      buckets.get(newKey)!.push(building);
    }

    // Merge into existing aligned tiles or create new ones
    for (const [newKey, buildings] of buckets) {
      const existingTile = await buildingTileStorage.get(newKey);
      if (existingTile) {
        // Append (dedup by ID)
        const existingIds = new Set(existingTile.buildings.map((b) => b.id));
        for (const b of buildings) {
          if (!existingIds.has(b.id)) {
            existingTile.buildings.push(b);
          }
        }
        await buildingTileStorage.put(existingTile);
      } else {
        await buildingTileStorage.put({
          tileKey: newKey,
          buildings,
          fetchedAt: oldTile.fetchedAt,
        });
      }
    }

    // Remove old unaligned tile
    await buildingTileStorage.remove(oldKey);
    tilesProcessed++;
  }

  // Update import metadata with corrected counts
  const metadata = await importMetadataStorage.get('israel_import');
  if (metadata) {
    const newKeys = await buildingTileStorage.getAllKeys();
    metadata.totalTiles = newKeys.length;
    metadata.completedTiles = newKeys.length;
    // Recount total buildings
    let totalBuildings = 0;
    for (const key of newKeys) {
      const tile = await buildingTileStorage.get(key);
      if (tile) totalBuildings += tile.buildings.length;
    }
    metadata.totalBuildings = totalBuildings;
    await importMetadataStorage.put(metadata);
  }

  console.log(`[BuildingDB] Migration complete. ${tilesProcessed} tiles re-keyed.`);
  migrationChecked = true;
  return { migrated: true, tilesProcessed };
}

// --- Public API ---

/** Get all buildings in a bounding box from IndexedDB */
export async function getBuildingsInBounds(bounds: {
  south: number;
  west: number;
  north: number;
  east: number;
}): Promise<Building[]> {
  // Auto-migrate on first call if needed
  if (!migrationChecked) {
    await migrateUnalignedTiles();
  }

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
  const keys = await buildingTileStorage.getAllKeys();
  return keys.length;
}

/** Reset migration flag (for testing) */
export function resetMigrationFlag(): void {
  migrationChecked = false;
}
