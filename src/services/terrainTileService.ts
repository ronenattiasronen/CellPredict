// ============================================================
// Terrain Tile Fetcher Service
// ============================================================
// Fetches Mapzen Terrain Tiles from AWS S3 and decodes elevation
// from PNG Terrarium encoding.
//
// Terrarium encoding: elevation = (R × 256 + G + B / 256) - 32768
// Source: https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png
// Free, no auth required. ~4m resolution at zoom 15 (31°N).

import { terrainTileStorage, type TerrainTile } from './storageService.js';

const TERRAIN_TILE_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const TILE_SIZE_PX = 256;
const DEFAULT_ZOOM = 15; // ~4.1m/pixel at 31°N latitude
const MAX_CONCURRENT_FETCHES = 6; // Browser HTTP/2 concurrency

// --- Tile Coordinate Math (Web Mercator) ---

/**
 * Convert lat/lng to tile coordinates at a given zoom level.
 * Standard Web Mercator (slippy map) tile numbering.
 */
export function latLngToTile(
  lat: number,
  lng: number,
  zoom: number,
): { x: number; y: number } {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
  );
  return { x, y };
}

/**
 * Get the geographic bounding box of a tile.
 * Returns { south, west, north, east } in degrees.
 */
export function tileBounds(
  x: number,
  y: number,
  zoom: number,
): { south: number; west: number; north: number; east: number } {
  const n = Math.pow(2, zoom);
  const west = (x / n) * 360 - 180;
  const east = ((x + 1) / n) * 360 - 180;
  const north = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  const south =
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 1)) / n))) * 180) / Math.PI;
  return { south, west, north, east };
}

/**
 * Get all tile keys ("z/x/y") that cover a geographic bounding box.
 */
export function getTileKeysForBounds(
  bounds: { south: number; west: number; north: number; east: number },
  zoom: number = DEFAULT_ZOOM,
): string[] {
  const topLeft = latLngToTile(bounds.north, bounds.west, zoom);
  const bottomRight = latLngToTile(bounds.south, bounds.east, zoom);

  const keys: string[] = [];
  for (let x = topLeft.x; x <= bottomRight.x; x++) {
    for (let y = topLeft.y; y <= bottomRight.y; y++) {
      keys.push(`${zoom}/${x}/${y}`);
    }
  }
  return keys;
}

/**
 * Parse a tile key string into its components.
 */
export function parseTileKey(key: string): { z: number; x: number; y: number } {
  const parts = key.split('/');
  return { z: parseInt(parts[0], 10), x: parseInt(parts[1], 10), y: parseInt(parts[2], 10) };
}

// --- PNG Fetch & Decode ---

/**
 * Decode Terrarium-encoded PNG image data into elevation values.
 * Terrarium encoding: elevation = (R × 256 + G + B / 256) - 32768
 *
 * @param imageData — Uint8ClampedArray from canvas getImageData (RGBA, 4 bytes per pixel)
 * @returns Flat array of 256×256 = 65536 elevation values in meters
 */
export function decodeTerrarium(imageData: Uint8ClampedArray): number[] {
  const elevations: number[] = new Array(TILE_SIZE_PX * TILE_SIZE_PX);
  for (let i = 0; i < elevations.length; i++) {
    const r = imageData[i * 4];
    const g = imageData[i * 4 + 1];
    const b = imageData[i * 4 + 2];
    elevations[i] = r * 256 + g + b / 256 - 32768;
  }
  return elevations;
}

/**
 * Fetch and decode a single terrain tile from AWS S3.
 * Returns the decoded elevation array (65536 values).
 */
export async function fetchAndDecodeTile(
  z: number,
  x: number,
  y: number,
): Promise<number[]> {
  const url = `${TERRAIN_TILE_URL}/${z}/${x}/${y}.png`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch terrain tile ${z}/${x}/${y}: ${response.status}`);
  }

  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);

  // Decode on an OffscreenCanvas (works in main thread and workers)
  const canvas = new OffscreenCanvas(TILE_SIZE_PX, TILE_SIZE_PX);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create 2D context for terrain tile decode');

  ctx.drawImage(bitmap, 0, 0);
  const imageData = ctx.getImageData(0, 0, TILE_SIZE_PX, TILE_SIZE_PX);
  bitmap.close();

  return decodeTerrarium(imageData.data);
}

// --- Batch Fetching with Caching ---

/**
 * Fetch terrain tiles for a bounding box, using IndexedDB cache for already-fetched tiles.
 * Fetches missing tiles in parallel (up to MAX_CONCURRENT_FETCHES at once).
 *
 * @param bounds — Geographic bounding box
 * @param zoom — Zoom level (default: 15, ~4m/pixel at 31°N)
 * @returns Array of all TerrainTile objects covering the bounds
 */
export async function fetchTerrainTilesForBounds(
  bounds: { south: number; west: number; north: number; east: number },
  zoom: number = DEFAULT_ZOOM,
): Promise<TerrainTile[]> {
  const tileKeys = getTileKeysForBounds(bounds, zoom);
  if (tileKeys.length === 0) return [];

  // Check IndexedDB cache
  const cachedTiles = await terrainTileStorage.getByKeys(tileKeys);
  const cachedKeySet = new Set(cachedTiles.map((t) => t.tileKey));
  const missingKeys = tileKeys.filter((k) => !cachedKeySet.has(k));

  if (missingKeys.length === 0) {
    return cachedTiles;
  }

  // Fetch missing tiles with concurrency limit
  const newTiles: TerrainTile[] = [];
  for (let i = 0; i < missingKeys.length; i += MAX_CONCURRENT_FETCHES) {
    const batch = missingKeys.slice(i, i + MAX_CONCURRENT_FETCHES);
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

    for (const result of batchResults) {
      if (result.status === 'fulfilled') {
        newTiles.push(result.value);
      } else {
        console.warn('[TerrainTileService] Failed to fetch tile:', result.reason);
      }
    }
  }

  // Cache newly fetched tiles
  if (newTiles.length > 0) {
    await terrainTileStorage.putAll(newTiles);
  }

  return [...cachedTiles, ...newTiles];
}
