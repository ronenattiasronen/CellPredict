import { describe, it, expect } from 'vitest';
import { haversineDistance, bearing } from '../../utils/geoUtils.js';

describe('geoUtils', () => {
  describe('haversineDistance', () => {
    it('returns 0 for same point', () => {
      expect(haversineDistance(32.0853, 34.7818, 32.0853, 34.7818)).toBe(0);
    });

    it('computes distance between Tel Aviv and Jerusalem (~54 km)', () => {
      const dist = haversineDistance(32.0853, 34.7818, 31.7683, 35.2137);
      expect(dist).toBeGreaterThan(50);
      expect(dist).toBeLessThan(60);
    });

    it('computes short distance accurately', () => {
      // Two points ~1 km apart in Tel Aviv (0.009 deg lat ~ 1 km)
      const dist = haversineDistance(32.0741, 34.7922, 32.0831, 34.7922);
      expect(dist).toBeGreaterThan(0.9);
      expect(dist).toBeLessThan(1.1);
    });
  });

  describe('bearing', () => {
    it('returns ~0 for due north', () => {
      const b = bearing(32.0, 34.78, 33.0, 34.78);
      expect(b).toBeCloseTo(0, 0);
    });

    it('returns ~90 for due east', () => {
      const b = bearing(32.0, 34.0, 32.0, 35.0);
      expect(b).toBeCloseTo(90, 0);
    });

    it('returns ~180 for due south', () => {
      const b = bearing(33.0, 34.78, 32.0, 34.78);
      expect(b).toBeCloseTo(180, 0);
    });

    it('returns ~270 for due west', () => {
      const b = bearing(32.0, 35.0, 32.0, 34.0);
      expect(b).toBeCloseTo(270, 0);
    });

    it('returns value in [0, 360)', () => {
      const b = bearing(32.0853, 34.7818, 31.7683, 35.2137);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThan(360);
    });
  });
});
