import { describe, it, expect } from 'vitest';
import { generateIsraelTileKeys } from '../../services/israelBuildingImporter.js';
import { getTileKeysForBounds, alignToTileGrid } from '../../services/buildingDbService.js';

describe('israelBuildingImporter', () => {
  describe('generateIsraelTileKeys', () => {
    it('returns more than 500 tiles', () => {
      const keys = generateIsraelTileKeys();
      expect(keys.length).toBeGreaterThan(500);
    });

    it('returns fewer than 1000 tiles', () => {
      const keys = generateIsraelTileKeys();
      expect(keys.length).toBeLessThan(1000);
    });

    it('all tiles are within Israel bounds (with aligned margins)', () => {
      const keys = generateIsraelTileKeys();
      for (const key of keys) {
        const [latStr, lngStr] = key.split('_');
        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);

        // Each tile starts at (lat, lng) and extends +0.1 deg
        // Israel aligned bounds: south=29.40, north=33.40, west=34.20, east=35.90
        expect(lat).toBeGreaterThanOrEqual(29.39); // small float tolerance
        expect(lat).toBeLessThan(33.41);
        expect(lng).toBeGreaterThanOrEqual(34.19);
        expect(lng).toBeLessThan(35.91);
      }
    });

    it('contains no duplicate keys', () => {
      const keys = generateIsraelTileKeys();
      const uniqueKeys = new Set(keys);
      expect(uniqueKeys.size).toBe(keys.length);
    });

    it('all tile keys are properly formatted (XX.XX_XX.XX pattern)', () => {
      const keys = generateIsraelTileKeys();
      for (const key of keys) {
        expect(key).toMatch(/^-?\d+\.\d{2}_-?\d+\.\d{2}$/);
      }
    });

    it('includes a tile covering Tel Aviv (32.07, 34.79)', () => {
      const keys = generateIsraelTileKeys();
      // Tel Aviv (32.07, 34.79): aligned tile starts at lat=32.00, lng=34.70
      expect(keys).toContain('32.00_34.70');
    });

    it('includes a tile covering Eilat (29.55, 34.95)', () => {
      const keys = generateIsraelTileKeys();
      // Eilat at (29.55, 34.95): aligned tile starts at lat=29.50, lng=34.90
      expect(keys).toContain('29.50_34.90');
    });

    it('all tile keys are aligned to the 0.1° grid', () => {
      const keys = generateIsraelTileKeys();
      for (const key of keys) {
        const [latStr, lngStr] = key.split('_');
        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);
        expect(Math.abs(lat - alignToTileGrid(lat))).toBeLessThan(0.001);
        expect(Math.abs(lng - alignToTileGrid(lng))).toBeLessThan(0.001);
      }
    });

    it('tile keys match what getTileKeysForBounds produces for the same area', () => {
      // CRITICAL: This test ensures import and query use the same key grid
      const israelKeys = new Set(generateIsraelTileKeys());

      // Query for Tel Aviv area
      const queryKeys = getTileKeysForBounds({
        south: 32.0,
        north: 32.15,
        west: 34.7,
        east: 34.85,
      });

      // Every query key should exist in the Israel import set
      for (const key of queryKeys) {
        expect(israelKeys.has(key)).toBe(true);
      }
    });
  });
});
