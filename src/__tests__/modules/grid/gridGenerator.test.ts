import { describe, it, expect } from 'vitest';
import { generateGrid, GridTooLargeError, MAX_GRID_POINTS } from '../../../modules/grid/gridGenerator.js';
import type { GeoPolygon } from '../../../models/types.js';

describe('generateGrid', () => {
  // Simple rectangle polygon in Tel Aviv area (~1km x 1km)
  const polygon: GeoPolygon = {
    coordinates: [[
      [34.77, 32.07],
      [34.78, 32.07],
      [34.78, 32.08],
      [34.77, 32.08],
      [34.77, 32.07], // closed ring
    ]],
  };

  it('generates points within the polygon', () => {
    const grid = generateGrid(polygon, 200);
    expect(grid.length).toBeGreaterThan(0);
  });

  it('all points are within bounding box', () => {
    const grid = generateGrid(polygon, 200);
    for (const point of grid) {
      expect(point.lat).toBeGreaterThanOrEqual(32.07);
      expect(point.lat).toBeLessThanOrEqual(32.08);
      expect(point.lng).toBeGreaterThanOrEqual(34.77);
      expect(point.lng).toBeLessThanOrEqual(34.78);
    }
  });

  it('generates more points at finer resolution', () => {
    const coarse = generateGrid(polygon, 500);
    const fine = generateGrid(polygon, 100);
    expect(fine.length).toBeGreaterThan(coarse.length);
  });

  it('each point has lat and lng', () => {
    const grid = generateGrid(polygon, 200);
    for (const point of grid) {
      expect(typeof point.lat).toBe('number');
      expect(typeof point.lng).toBe('number');
    }
  });

  it('does not throw for normal grid sizes', () => {
    // ~1km x 1km at 50m resolution → ~400 points — well under cap
    expect(() => generateGrid(polygon, 50)).not.toThrow();
  });

  it('throws GridTooLargeError for extremely large grids', () => {
    // Very large polygon (~100km x 100km) at 1m resolution → millions of points
    const hugePolygon: GeoPolygon = {
      coordinates: [[
        [34.0, 31.0],
        [35.0, 31.0],
        [35.0, 32.0],
        [34.0, 32.0],
        [34.0, 31.0],
      ]],
    };

    expect(() => generateGrid(hugePolygon, 1)).toThrow(GridTooLargeError);
  });

  it('GridTooLargeError contains point count and cap', () => {
    const hugePolygon: GeoPolygon = {
      coordinates: [[
        [34.0, 31.0],
        [35.0, 31.0],
        [35.0, 32.0],
        [34.0, 32.0],
        [34.0, 31.0],
      ]],
    };

    try {
      generateGrid(hugePolygon, 1);
      expect.fail('Should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(GridTooLargeError);
      const err = e as GridTooLargeError;
      expect(err.pointCount).toBeGreaterThan(MAX_GRID_POINTS);
      expect(err.cap).toBe(MAX_GRID_POINTS);
    }
  });
});
