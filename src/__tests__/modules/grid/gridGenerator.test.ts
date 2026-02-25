import { describe, it, expect } from 'vitest';
import { generateGrid } from '../../../modules/grid/gridGenerator.js';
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
});
