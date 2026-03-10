// ============================================================
// Elevation DB Service — Spatial queries + O(1) Elevation Lookup
// ============================================================
// Provides tile-based spatial indexing and querying for terrain
// elevation data stored in IndexedDB. The key export is
// buildElevationLookup() which creates an O(1) function for
// looking up elevation at any lat/lng from cached terrain tiles.

import { terrainTileStorage, type TerrainTile } from './storageService.js';
import { fetchTerrainTilesForBounds } from './terrainTileService.js';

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

/**
 * Top-level helper: fetch terrain tiles for a bounding box (with caching)
 * and return an O(1) elevation lookup function.
 *
 * This is the main entry point called by AnalysisPanel before running any module.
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
