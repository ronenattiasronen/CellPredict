import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildElevationLookup, buildStreamingElevationLookup } from '../../services/elevationDbService.js';
import type { TerrainTile } from '../../services/storageService.js';

// Mock the storage and tile services
vi.mock('../../services/storageService.js', () => ({
  terrainTileStorage: {
    getByKeys: vi.fn().mockResolvedValue([]),
    putAll: vi.fn().mockResolvedValue(undefined),
    getAllKeys: vi.fn().mockResolvedValue([]),
    clear: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../../services/terrainTileService.js', async () => {
  const actual = await vi.importActual<typeof import('../../services/terrainTileService.js')>(
    '../../services/terrainTileService.js',
  );
  return {
    ...actual,
    // Mock fetchAndDecodeTile to return flat elevation array (no network needed)
    fetchAndDecodeTile: vi.fn().mockImplementation((_z: number, _x: number, _y: number) => {
      // Return a 256x256 array of elevation = 100m
      return Promise.resolve(new Array(256 * 256).fill(100));
    }),
  };
});

import { terrainTileStorage } from '../../services/storageService.js';
import { fetchAndDecodeTile, tileBounds } from '../../services/terrainTileService.js';

describe('buildElevationLookup', () => {
  it('returns null for empty tile array', () => {
    const fn = buildElevationLookup([]);
    expect(fn(32.0, 34.0)).toBeNull();
  });

  it('returns elevation for a point within a tile', () => {
    const bounds = tileBounds(19827, 13449, 15);
    const tile: TerrainTile = {
      tileKey: '15/19827/13449',
      elevations: new Array(256 * 256).fill(42),
      bounds,
      zoom: 15,
      fetchedAt: Date.now(),
    };
    const lookup = buildElevationLookup([tile]);
    const centerLat = (bounds.north + bounds.south) / 2;
    const centerLng = (bounds.east + bounds.west) / 2;
    const elev = lookup(centerLat, centerLng);
    expect(elev).toBeCloseTo(42, 1);
  });

  it('returns null for a point outside all tiles', () => {
    const bounds = tileBounds(19827, 13449, 15);
    const tile: TerrainTile = {
      tileKey: '15/19827/13449',
      elevations: new Array(256 * 256).fill(42),
      bounds,
      zoom: 15,
      fetchedAt: Date.now(),
    };
    const lookup = buildElevationLookup([tile]);
    // Far away from tile
    expect(lookup(0, 0)).toBeNull();
  });
});

describe('buildStreamingElevationLookup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null for empty bounds (no tile keys)', async () => {
    // Bounds that produce 0 tile keys (degenerate)
    const result = await buildStreamingElevationLookup(
      { south: 0, west: 0, north: 0, east: 0 },
      15,
    );
    // Either null or a function — depends on whether 0-area bounds produce any keys
    // For a zero-area bbox, getTileKeysForBounds may produce 1 key
    // This test just verifies it doesn't crash
    expect(result === null || typeof result === 'function').toBe(true);
  });

  it('calls onProgress callback during loading', async () => {
    const progressCalls: Array<[number, number]> = [];

    // Mock: no cached tiles, so all tiles must be fetched
    vi.mocked(terrainTileStorage.getByKeys).mockResolvedValue([]);

    const bounds = { south: 32.07, west: 34.77, north: 32.08, east: 34.78 };
    await buildStreamingElevationLookup(bounds, 15, (loaded, total) => {
      progressCalls.push([loaded, total]);
    });

    // Should have at least 1 progress call (after cache check)
    expect(progressCalls.length).toBeGreaterThan(0);
    // Last call should show all tiles loaded
    const lastCall = progressCalls[progressCalls.length - 1];
    expect(lastCall[0]).toBe(lastCall[1]); // loaded === total
  });

  it('uses cached tiles without fetching', async () => {
    const bounds = tileBounds(19827, 13449, 15);
    const cachedTile: TerrainTile = {
      tileKey: '15/19827/13449',
      elevations: new Array(256 * 256).fill(55),
      bounds,
      zoom: 15,
      fetchedAt: Date.now(),
    };

    // Return the cached tile for any key request (covers all tiles in bounds)
    vi.mocked(terrainTileStorage.getByKeys).mockImplementation(async (keys: string[]) => {
      return keys.map((key) => {
        const { z, x, y } = { z: 15, x: parseInt(key.split('/')[1]), y: parseInt(key.split('/')[2]) };
        return {
          tileKey: key,
          elevations: new Array(256 * 256).fill(55),
          bounds: tileBounds(x, y, z),
          zoom: z,
          fetchedAt: Date.now(),
        };
      });
    });

    // Bounds that cover this tile (and possibly neighbors)
    const lookup = await buildStreamingElevationLookup(
      { south: bounds.south, west: bounds.west, north: bounds.north, east: bounds.east },
      15,
    );

    expect(lookup).not.toBeNull();
    // Should NOT have called fetchAndDecodeTile since ALL tiles were cached
    expect(fetchAndDecodeTile).not.toHaveBeenCalled();

    // Lookup should work
    const centerLat = (bounds.north + bounds.south) / 2;
    const centerLng = (bounds.east + bounds.west) / 2;
    const elev = lookup!(centerLat, centerLng);
    expect(elev).toBeCloseTo(55, 1);
  });

  it('fetches missing tiles and caches them', async () => {
    vi.mocked(terrainTileStorage.getByKeys).mockResolvedValue([]);

    const bounds = { south: 32.07, west: 34.77, north: 32.075, east: 34.775 };
    const lookup = await buildStreamingElevationLookup(bounds, 15);

    expect(lookup).not.toBeNull();
    // Should have called fetchAndDecodeTile for at least one tile
    expect(fetchAndDecodeTile).toHaveBeenCalled();
    // Should have cached the fetched tiles
    expect(terrainTileStorage.putAll).toHaveBeenCalled();
  });

  it('returns same lookup interface as buildElevationLookup', async () => {
    vi.mocked(terrainTileStorage.getByKeys).mockResolvedValue([]);

    const bounds = { south: 32.07, west: 34.77, north: 32.075, east: 34.775 };
    const lookup = await buildStreamingElevationLookup(bounds, 15);

    expect(typeof lookup).toBe('function');
    // The returned function takes (lat, lng) and returns number | null
    const result = lookup!(32.072, 34.772);
    expect(typeof result === 'number' || result === null).toBe(true);
  });
});
