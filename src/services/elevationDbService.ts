// ============================================================
// Elevation DB Service — Spatial queries + O(1) Elevation Lookup
// ============================================================
// Provides tile-based spatial indexing and querying for terrain
// elevation data stored in IndexedDB. The key export is
// buildElevationLookup() which creates an O(1) function for
// looking up elevation at any lat/lng from cached terrain tiles.

import { terrainTileStorage, type TerrainTile } from './storageService.js';
import {
  fetchTerrainTilesForBounds,
  getTileKeysForBounds,
  parseTileKey,
  fetchAndDecodeTile,
  tileBounds,
} from './terrainTileService.js';

const TILE_SIZE_PX = 256;

/** Type alias for the elevation lookup function used throughout the app */
export type ElevationLookupFn = (lat: number, lng: number) => number | null;

/**
 * Build an O(1) elevation lookup function from an array of terrain tiles.
 *
 * The returned function takes (lat, lng) and returns the elevation in meters
 * (bilinear interpolation between the 4 nearest pixel values), or null if
 * the point falls outside all loaded tiles.
 *
 * Performance: O(1) per lookup — tiles are indexed by key in a Map for
 * instant access, and pixel coordinates are computed by simple arithmetic.
 */
export function buildElevationLookup(tiles: TerrainTile[]): ElevationLookupFn {
  if (tiles.length === 0) return () => null;

  // Build a lookup map keyed by tileKey for O(1) tile access
  const tileMap = new Map<string, TerrainTile>();
  for (const tile of tiles) {
    tileMap.set(tile.tileKey, tile);
  }

  // Extract zoom level from the first tile (all tiles should have the same zoom)
  const zoom = tiles[0].zoom;

  return (lat: number, lng: number): number | null => {
    // Determine which tile contains this point
    const n = Math.pow(2, zoom);
    const tileX = Math.floor(((lng + 180) / 360) * n);
    const latRad = (lat * Math.PI) / 180;
    const tileY = Math.floor(
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
    );
    const key = `${zoom}/${tileX}/${tileY}`;

    const tile = tileMap.get(key);
    if (!tile) return null;

    // Compute fractional pixel coordinates within the tile
    const { south, west, north, east } = tile.bounds;
    const lngFraction = (lng - west) / (east - west);
    const latFraction = (north - lat) / (north - south);

    // Convert to pixel coordinates (0–255)
    const pixelXf = lngFraction * (TILE_SIZE_PX - 1);
    const pixelYf = latFraction * (TILE_SIZE_PX - 1);

    // Clamp to tile bounds
    const px = Math.max(0, Math.min(TILE_SIZE_PX - 1, pixelXf));
    const py = Math.max(0, Math.min(TILE_SIZE_PX - 1, pixelYf));

    // Bilinear interpolation between 4 nearest pixels
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const x1 = Math.min(x0 + 1, TILE_SIZE_PX - 1);
    const y1 = Math.min(y0 + 1, TILE_SIZE_PX - 1);

    const fx = px - x0; // fractional part in x
    const fy = py - y0; // fractional part in y

    const e00 = tile.elevations[y0 * TILE_SIZE_PX + x0];
    const e10 = tile.elevations[y0 * TILE_SIZE_PX + x1];
    const e01 = tile.elevations[y1 * TILE_SIZE_PX + x0];
    const e11 = tile.elevations[y1 * TILE_SIZE_PX + x1];

    // Bilinear interpolation
    const elevation =
      e00 * (1 - fx) * (1 - fy) +
      e10 * fx * (1 - fy) +
      e01 * (1 - fx) * fy +
      e11 * fx * fy;

    return elevation;
  };
}

/**
 * Get the number of cached terrain tiles in IndexedDB.
 */
export async function getCachedTerrainTileCount(): Promise<number> {
  const keys = await terrainTileStorage.getAllKeys();
  return keys.length;
}

/**
 * Clear all cached terrain tiles from IndexedDB.
 */
export async function clearCachedTerrainTiles(): Promise<void> {
  await terrainTileStorage.clear();
}

/** Maximum number of tiles to fetch concurrently (matches browser HTTP/2 limit). */
const STREAMING_BATCH_SIZE = 6;

/** Default zoom level for terrain tiles (~4m/pixel at 31°N). */
const DEFAULT_ZOOM = 15;

/**
 * Build an elevation lookup function by streaming terrain tiles incrementally.
 *
 * Unlike `getElevationsForAnalysis()` which bulk-loads all tiles into an
 * intermediate array then builds a Map (2× memory), this function:
 * 1. Loads cached tiles from IndexedDB directly into a Map (no intermediate array)
 * 2. Fetches missing tiles in batches of 6, adding each to the Map as it arrives
 * 3. Yields to the event loop between batches (GC can run, UI stays responsive)
 * 4. Reports progress via optional callback
 *
 * The returned function is identical to `buildElevationLookup()` — same O(1)
 * bilinear interpolation, same interface.
 *
 * @param bounds — Geographic bounding box covering all TX→RX paths
 * @param zoom — Zoom level (default: 15)
 * @param onProgress — Optional callback: (loadedTiles, totalTiles) => void
 * @returns Elevation lookup function, or null if no tile keys cover the bounds
 */
export async function buildStreamingElevationLookup(
  bounds: { south: number; west: number; north: number; east: number },
  zoom: number = DEFAULT_ZOOM,
  onProgress?: (loaded: number, total: number) => void,
): Promise<ElevationLookupFn | null> {
  // 1. Compute tile keys (pure math, no allocation)
  const tileKeys = getTileKeysForBounds(bounds, zoom);
  if (tileKeys.length === 0) return null;

  const totalTiles = tileKeys.length;
  const tileMap = new Map<string, TerrainTile>();

  // 2. Load cached tiles from IndexedDB directly into the Map
  const cachedTiles = await terrainTileStorage.getByKeys(tileKeys);
  for (const tile of cachedTiles) {
    tileMap.set(tile.tileKey, tile);
  }
  onProgress?.(tileMap.size, totalTiles);

  // 3. Determine which tiles are still missing
  const missingKeys = tileKeys.filter((k) => !tileMap.has(k));

  // 4. Fetch missing tiles in batches, adding each to the Map as it arrives
  for (let i = 0; i < missingKeys.length; i += STREAMING_BATCH_SIZE) {
    const batch = missingKeys.slice(i, i + STREAMING_BATCH_SIZE);
    const batchResults = await Promise.allSettled(
      batch.map(async (key) => {
        const { z, x, y } = parseTileKey(key);
        const elevations = await fetchAndDecodeTile(z, x, y);
        const bounds = tileBounds(x, y, z);
        const tile: TerrainTile = {
          tileKey: key,
          elevations,
          bounds,
          zoom: z,
          fetchedAt: Date.now(),
        };
        return tile;
      }),
    );

    // Add successful tiles to the Map immediately (no intermediate array)
    const newBatchTiles: TerrainTile[] = [];
    for (const result of batchResults) {
      if (result.status === 'fulfilled') {
        tileMap.set(result.value.tileKey, result.value);
        newBatchTiles.push(result.value);
      } else {
        console.warn('[ElevationDbService] Failed to fetch tile:', result.reason);
      }
    }

    // Cache newly fetched tiles in IndexedDB
    if (newBatchTiles.length > 0) {
      await terrainTileStorage.putAll(newBatchTiles);
    }

    onProgress?.(tileMap.size, totalTiles);

    // 5. Yield to event loop between batches — lets GC run and UI stays responsive
    if (i + STREAMING_BATCH_SIZE < missingKeys.length) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  if (tileMap.size === 0) return null;

  // 6. Build and return the same O(1) lookup function (backed by the populated Map)
  return (lat: number, lng: number): number | null => {
    const n = Math.pow(2, zoom);
    const tileX = Math.floor(((lng + 180) / 360) * n);
    const latRad = (lat * Math.PI) / 180;
    const tileY = Math.floor(
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
    );
    const key = `${zoom}/${tileX}/${tileY}`;

    const tile = tileMap.get(key);
    if (!tile) return null;

    const { south, west, north, east } = tile.bounds;
    const lngFraction = (lng - west) / (east - west);
    const latFraction = (north - lat) / (north - south);

    const pixelXf = lngFraction * (TILE_SIZE_PX - 1);
    const pixelYf = latFraction * (TILE_SIZE_PX - 1);

    const px = Math.max(0, Math.min(TILE_SIZE_PX - 1, pixelXf));
    const py = Math.max(0, Math.min(TILE_SIZE_PX - 1, pixelYf));

    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const x1 = Math.min(x0 + 1, TILE_SIZE_PX - 1);
    const y1 = Math.min(y0 + 1, TILE_SIZE_PX - 1);

    const fx = px - x0;
    const fy = py - y0;

    const e00 = tile.elevations[y0 * TILE_SIZE_PX + x0];
    const e10 = tile.elevations[y0 * TILE_SIZE_PX + x1];
    const e01 = tile.elevations[y1 * TILE_SIZE_PX + x0];
    const e11 = tile.elevations[y1 * TILE_SIZE_PX + x1];

    return (
      e00 * (1 - fx) * (1 - fy) +
      e10 * fx * (1 - fy) +
      e01 * (1 - fx) * fy +
      e11 * fx * fy
    );
  };
}

/**
 * Top-level helper: fetch terrain tiles for a bounding box (with caching)
 * and return an O(1) elevation lookup function.
 *
 * @deprecated Use `buildStreamingElevationLookup()` instead — it streams tiles
 * incrementally instead of bulk-loading, using half the memory.
 *
 * @param bounds — Geographic bounding box covering all TX→RX paths
 * @param zoom — Zoom level (default: 15)
 * @returns Elevation lookup function, or null if no tiles could be fetched
 */
export async function getElevationsForAnalysis(
  bounds: { south: number; west: number; north: number; east: number },
  zoom?: number,
): Promise<ElevationLookupFn | null> {
  try {
    const tiles = await fetchTerrainTilesForBounds(bounds, zoom);
    if (tiles.length === 0) return null;
    return buildElevationLookup(tiles);
  } catch (err) {
    console.warn('[ElevationDbService] Failed to fetch terrain tiles:', err);
    return null;
  }
}
