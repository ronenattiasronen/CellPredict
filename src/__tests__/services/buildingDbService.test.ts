import { describe, it, expect } from 'vitest';
import { formatTileKey, getTileKeysForBounds } from '../../services/buildingDbService.js';

describe('buildingDbService', () => {
  describe('formatTileKey', () => {
    it('formats positive coordinates correctly', () => {
      expect(formatTileKey(29.5, 34.2)).toBe('29.50_34.20');
    });

    it('formats coordinates with many decimal places (truncated to 2)', () => {
      expect(formatTileKey(32.07777, 34.79999)).toBe('32.08_34.80');
    });

    it('formats integer coordinates with trailing zeros', () => {
      expect(formatTileKey(32, 35)).toBe('32.00_35.00');
    });

    it('formats negative coordinates correctly', () => {
      expect(formatTileKey(-33.5, -70.6)).toBe('-33.50_-70.60');
    });

    it('formats mixed positive/negative coordinates', () => {
      expect(formatTileKey(-10.1, 34.2)).toBe('-10.10_34.20');
    });

    it('formats zero coordinates', () => {
      expect(formatTileKey(0, 0)).toBe('0.00_0.00');
    });
  });

  describe('getTileKeysForBounds', () => {
    it('returns a single tile for bounds within one 0.1-degree tile', () => {
      // Bounds entirely within one tile: lat [32.0, 32.05], lng [34.7, 34.75]
      const keys = getTileKeysForBounds({
        south: 32.01,
        north: 32.05,
        west: 34.71,
        east: 34.75,
      });
      expect(keys).toHaveLength(1);
      expect(keys[0]).toBe(formatTileKey(32.0, 34.7));
    });

    it('returns multiple tiles for bounds spanning 0.3 degrees', () => {
      // lng spans 34.7 to 35.0 -> tiles at 34.7, 34.8, 34.9 = 3 lng tiles
      // (34.9 + 0.1 = 35.0000...01 > 35.0 due to floating point, so 35.0 excluded)
      // lat spans 32.0 to 32.0 -> 1 lat tile
      const keys = getTileKeysForBounds({
        south: 32.0,
        north: 32.05,
        west: 34.7,
        east: 35.0,
      });
      // lat: floor(32.0/0.1)*0.1=32.0, floor(32.05/0.1)*0.1=32.0 => 1 lat step
      // lng: floor(34.7/0.1)*0.1=34.7 to endLng=35.0, loop yields 34.7, 34.8, 34.9 => 3 tiles
      expect(keys).toHaveLength(3);
      expect(keys).toContain(formatTileKey(32.0, 34.7));
      expect(keys).toContain(formatTileKey(32.0, 34.8));
      expect(keys).toContain(formatTileKey(32.0, 34.9));
    });

    it('returns correct tiles when bounds cross tile boundaries', () => {
      // South edge in one tile, north edge in next
      const keys = getTileKeysForBounds({
        south: 32.08,
        north: 32.12,
        west: 34.78,
        east: 34.82,
      });
      // lat: floor(32.08/0.1)*0.1=32.0, floor(32.12/0.1)*0.1=32.1 => 2 lat tiles
      // lng: floor(34.78/0.1)*0.1=34.7, floor(34.82/0.1)*0.1=34.8 => 2 lng tiles
      expect(keys).toHaveLength(4);
      expect(keys).toContain(formatTileKey(32.0, 34.7));
      expect(keys).toContain(formatTileKey(32.0, 34.8));
      expect(keys).toContain(formatTileKey(32.1, 34.7));
      expect(keys).toContain(formatTileKey(32.1, 34.8));
    });

    it('handles exact tile boundaries', () => {
      // Bounds exactly aligned to tile grid
      // Note: floating-point behavior means floor(34.8/0.1) = floor(347.999...) = 347 => 34.7
      // So endLng = 34.7, only 1 lng tile
      const keys = getTileKeysForBounds({
        south: 32.0,
        north: 32.1,
        west: 34.7,
        east: 34.8,
      });
      // lat: floor(32.0/0.1)*0.1=32.0, floor(32.1/0.1)*0.1=32.1 => 2 lat tiles
      // lng: floor(34.7/0.1)*0.1=34.7, floor(34.8/0.1)*0.1=34.7 => 1 lng tile (floating point)
      expect(keys).toHaveLength(2);
      expect(keys).toContain(formatTileKey(32.0, 34.7));
      expect(keys).toContain(formatTileKey(32.1, 34.7));
    });

    it('returns tiles for a point-like bounds (degenerate case)', () => {
      const keys = getTileKeysForBounds({
        south: 32.05,
        north: 32.05,
        west: 34.75,
        east: 34.75,
      });
      expect(keys).toHaveLength(1);
    });

    it('all returned keys are formatted consistently', () => {
      const keys = getTileKeysForBounds({
        south: 31.9,
        north: 32.2,
        west: 34.6,
        east: 34.9,
      });
      for (const key of keys) {
        // Each key should match the pattern "XX.XX_XX.XX" or "-XX.XX_-XX.XX"
        expect(key).toMatch(/^-?\d+\.\d{2}_-?\d+\.\d{2}$/);
      }
    });
  });
});
