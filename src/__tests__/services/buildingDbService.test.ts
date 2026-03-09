import { describe, it, expect } from 'vitest';
import { formatTileKey, getTileKeysForBounds, alignToTileGrid } from '../../services/buildingDbService.js';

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

  describe('alignToTileGrid', () => {
    it('aligns a value to 0.1 boundary (rounds down)', () => {
      expect(alignToTileGrid(32.05)).toBe(32.0);
      expect(alignToTileGrid(32.09)).toBe(32.0);
      expect(alignToTileGrid(32.1)).toBe(32.1);
    });

    it('aligns values that are already on boundaries', () => {
      expect(alignToTileGrid(32.0)).toBe(32.0);
      expect(alignToTileGrid(29.4)).toBe(29.4);
      expect(alignToTileGrid(34.2)).toBe(34.2);
    });

    it('handles values near 0.1 boundaries (floating point edge cases)', () => {
      // 29.45 should align to 29.40
      expect(alignToTileGrid(29.45)).toBe(29.4);
      // 33.35 should align to 33.30
      expect(alignToTileGrid(33.35)).toBe(33.3);
    });

    it('handles negative values', () => {
      // Math.floor(-33.45 / 0.1) * 0.1 = Math.floor(-334.5) * 0.1 = -335 * 0.1 = -33.5
      expect(alignToTileGrid(-33.45)).toBe(-33.5);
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
      const keys = getTileKeysForBounds({
        south: 32.0,
        north: 32.05,
        west: 34.7,
        east: 35.0,
      });
      // lat: aligned 32.0 => 1 lat tile
      // lng: 34.7 to 35.0 => tiles at 34.7, 34.8, 34.9, 35.0 = 4 tiles
      expect(keys.length).toBeGreaterThanOrEqual(3);
      expect(keys).toContain(formatTileKey(32.0, 34.7));
      expect(keys).toContain(formatTileKey(32.0, 34.8));
      expect(keys).toContain(formatTileKey(32.0, 34.9));
    });

    it('returns correct tiles when bounds cross tile boundaries', () => {
      const keys = getTileKeysForBounds({
        south: 32.08,
        north: 32.12,
        west: 34.78,
        east: 34.82,
      });
      // lat: aligned(32.08)=32.0, aligned(32.12)=32.1 => 2 lat tiles
      // lng: aligned(34.78)=34.7, aligned(34.82)=34.8 => 2 lng tiles
      expect(keys).toHaveLength(4);
      expect(keys).toContain(formatTileKey(32.0, 34.7));
      expect(keys).toContain(formatTileKey(32.0, 34.8));
      expect(keys).toContain(formatTileKey(32.1, 34.7));
      expect(keys).toContain(formatTileKey(32.1, 34.8));
    });

    it('handles exact tile boundaries', () => {
      const keys = getTileKeysForBounds({
        south: 32.0,
        north: 32.1,
        west: 34.7,
        east: 34.8,
      });
      // Both endpoints align to tile boundaries -> 2 lat tiles, 2 lng tiles
      expect(keys.length).toBeGreaterThanOrEqual(2);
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

    it('generates keys that align with the import grid', () => {
      // This is the KEY integration test: when we query for bounds in Israel,
      // the generated keys must match what the importer would produce.
      // Israel bounds (aligned): south=29.40, west=34.20
      const queryKeys = getTileKeysForBounds({
        south: 32.0,
        north: 32.15,
        west: 34.7,
        east: 34.85,
      });

      // Every key should be on an aligned 0.1° grid
      for (const key of queryKeys) {
        const [latStr, lngStr] = key.split('_');
        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);
        const alignedLat = alignToTileGrid(lat);
        const alignedLng = alignToTileGrid(lng);
        expect(Math.abs(lat - alignedLat)).toBeLessThan(0.001);
        expect(Math.abs(lng - alignedLng)).toBeLessThan(0.001);
      }
    });

    it('does not accumulate floating-point errors over many iterations', () => {
      // Test a large bounding box that requires many iterations
      const keys = getTileKeysForBounds({
        south: 29.4,
        north: 33.4,
        west: 34.2,
        east: 35.9,
      });
      // Every key should have exactly 2 decimal places (no FP garbage)
      for (const key of keys) {
        expect(key).toMatch(/^-?\d+\.\d{2}_-?\d+\.\d{2}$/);
        // Parse and verify alignment
        const [latStr, lngStr] = key.split('_');
        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);
        expect(Math.abs(lat - alignToTileGrid(lat))).toBeLessThan(0.001);
        expect(Math.abs(lng - alignToTileGrid(lng))).toBeLessThan(0.001);
      }
      // Should be ~40 lat × 17 lng = ~680 tiles
      expect(keys.length).toBeGreaterThan(600);
      expect(keys.length).toBeLessThan(800);
    });
  });
});
