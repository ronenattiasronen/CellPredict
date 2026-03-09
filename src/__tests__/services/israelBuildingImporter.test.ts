import { describe, it, expect } from 'vitest';
import { generateIsraelTileKeys } from '../../services/israelBuildingImporter.js';

// Israel approximate bounds from the source
const ISRAEL_BOUNDS = {
  south: 29.45,
  north: 33.35,
  west: 34.20,
  east: 35.90,
};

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

    it('all tiles are within Israel bounds', () => {
      const keys = generateIsraelTileKeys();
      for (const key of keys) {
        const [latStr, lngStr] = key.split('_');
        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);

        // Each tile starts at (lat, lng) and extends +0.1 deg
        // The tile origin must be within or at the boundary of Israel
        expect(lat).toBeGreaterThanOrEqual(ISRAEL_BOUNDS.south - 0.01); // small float tolerance
        expect(lat).toBeLessThan(ISRAEL_BOUNDS.north + 0.01);
        expect(lng).toBeGreaterThanOrEqual(ISRAEL_BOUNDS.west - 0.01);
        expect(lng).toBeLessThan(ISRAEL_BOUNDS.east + 0.01);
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
      // Israel tiles start at 29.45 with step 0.1: 29.45, 29.55, ..., 32.05, ...
      // Tel Aviv (32.07, 34.79) is in tile starting at lat=32.05, lng=34.75
      // formatTileKey(32.05, 34.70) => "32.05_34.70"
      expect(keys).toContain('32.05_34.70');
    });

    it('includes a tile covering Eilat (29.55, 34.95)', () => {
      const keys = generateIsraelTileKeys();
      // Eilat at (29.55, 34.95) is in tile starting at lat=29.55, lng=34.90
      // formatTileKey(29.55, 34.9) => "29.55_34.90"
      expect(keys).toContain('29.55_34.90');
    });
  });
});
