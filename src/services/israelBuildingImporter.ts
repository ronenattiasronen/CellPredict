// ============================================================
// Israel Building Importer — One-Time OSM Import
// ============================================================
// Handles the full import of all buildings in Israel from OSM,
// tiled into 0.1-degree grid cells and stored in IndexedDB.
// Resumable: skips already-fetched tiles on re-run.

import {
  buildingTileStorage,
  importMetadataStorage,
  type BuildingTile,
  type ImportMetadata,
} from './storageService.js';
import { fetchBuildingsFromOSM } from './osmBuildingService.js';
import { getTileKeysForBounds, TILE_SIZE } from './buildingDbService.js';

// Israel approximate bounding box — aligned to 0.1° grid boundaries
const ISRAEL_BOUNDS = {
  south: 29.40,
  north: 33.40,
  west: 34.20,
  east: 35.90,
};

const RATE_LIMIT_MS = 2500; // 2.5 seconds between requests (conservative for Overpass)
const IMPORT_KEY = 'israel_import';

export interface ImportProgress {
  totalTiles: number;
  completedTiles: number;
  totalBuildings: number;
  status: ImportMetadata['status'];
  currentTileKey?: string;
  elapsedMs?: number;
}

export type ProgressCallback = (progress: ImportProgress) => void;

/** Generate all tile keys for Israel using the canonical aligned tile grid */
export function generateIsraelTileKeys(): string[] {
  return getTileKeysForBounds(ISRAEL_BOUNDS);
}

/** Get current import status */
export async function getImportStatus(): Promise<ImportMetadata | undefined> {
  return importMetadataStorage.get(IMPORT_KEY);
}

/** Run the full Israel building import. Resumable -- skips already-fetched tiles. */
export async function runIsraelImport(
  onProgress: ProgressCallback,
  abortSignal?: AbortSignal,
): Promise<void> {
  const allTileKeys = generateIsraelTileKeys();

  // Check which tiles are already cached
  const existingKeys = new Set(await buildingTileStorage.getAllKeys());
  const remainingKeys = allTileKeys.filter((k) => !existingKeys.has(k));

  // Count existing buildings
  let totalBuildings = 0;
  for (const key of existingKeys) {
    const tile = await buildingTileStorage.get(key);
    if (tile) totalBuildings += tile.buildings.length;
  }
  let completedTiles = existingKeys.size;
  const totalTiles = allTileKeys.length;

  // Update metadata
  const metadata: ImportMetadata = {
    key: IMPORT_KEY,
    totalTiles,
    completedTiles,
    totalBuildings,
    status: 'in_progress',
    startedAt: Date.now(),
  };
  await importMetadataStorage.put(metadata);

  const startTime = Date.now();

  for (const tileKey of remainingKeys) {
    if (abortSignal?.aborted) {
      metadata.status = 'cancelled';
      await importMetadataStorage.put(metadata);
      return;
    }

    // Parse tile key back to coordinates
    const [latStr, lngStr] = tileKey.split('_');
    const south = parseFloat(latStr);
    const west = parseFloat(lngStr);
    const north = Math.round((south + TILE_SIZE) * 100) / 100;
    const east = Math.round((west + TILE_SIZE) * 100) / 100;

    onProgress({
      totalTiles,
      completedTiles,
      totalBuildings,
      status: 'in_progress',
      currentTileKey: tileKey,
      elapsedMs: Date.now() - startTime,
    });

    try {
      const buildings = await fetchBuildingsFromOSM({ south, west, north, east });

      const tile: BuildingTile = {
        tileKey,
        buildings,
        fetchedAt: Date.now(),
      };
      await buildingTileStorage.put(tile);

      totalBuildings += buildings.length;
      completedTiles++;

      // Update metadata periodically
      metadata.completedTiles = completedTiles;
      metadata.totalBuildings = totalBuildings;
      await importMetadataStorage.put(metadata);
    } catch (error) {
      // On Overpass error, wait longer and retry
      console.warn(`Failed to fetch tile ${tileKey}:`, error);
      await delay(5000); // Extra wait on error
      // Don't increment -- will be retried on next run
      continue;
    }

    // Rate limit
    await delay(RATE_LIMIT_MS);
  }

  metadata.status = 'complete';
  metadata.completedTiles = completedTiles;
  metadata.totalBuildings = totalBuildings;
  metadata.completedAt = Date.now();
  await importMetadataStorage.put(metadata);

  onProgress({
    totalTiles,
    completedTiles,
    totalBuildings,
    status: 'complete',
    elapsedMs: Date.now() - startTime,
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
