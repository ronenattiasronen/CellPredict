import { describe, it, expect } from 'vitest';
import {
  log10,
  degToRad,
  radToDeg,
  clamp,
  normalizeAngle,
  angleDifference,
} from '../../utils/mathUtils.js';

describe('mathUtils', () => {
  describe('log10', () => {
    it('computes log base 10', () => {
      expect(log10(1)).toBe(0);
      expect(log10(10)).toBe(1);
      expect(log10(100)).toBe(2);
      expect(log10(1000)).toBe(3);
    });

    it('handles fractional values', () => {
      expect(log10(0.1)).toBeCloseTo(-1);
      expect(log10(0.01)).toBeCloseTo(-2);
    });
  });

  describe('degToRad', () => {
    it('converts degrees to radians', () => {
      expect(degToRad(0)).toBe(0);
      expect(degToRad(90)).toBeCloseTo(Math.PI / 2);
      expect(degToRad(180)).toBeCloseTo(Math.PI);
      expect(degToRad(360)).toBeCloseTo(2 * Math.PI);
    });
  });

  describe('radToDeg', () => {
    it('converts radians to degrees', () => {
      expect(radToDeg(0)).toBe(0);
      expect(radToDeg(Math.PI / 2)).toBeCloseTo(90);
      expect(radToDeg(Math.PI)).toBeCloseTo(180);
      expect(radToDeg(2 * Math.PI)).toBeCloseTo(360);
    });

    it('is inverse of degToRad', () => {
      expect(radToDeg(degToRad(45))).toBeCloseTo(45);
      expect(radToDeg(degToRad(123.456))).toBeCloseTo(123.456);
    });
  });

  describe('clamp', () => {
    it('returns value when within range', () => {
      expect(clamp(5, 0, 10)).toBe(5);
    });

    it('clamps to min', () => {
      expect(clamp(-5, 0, 10)).toBe(0);
    });

    it('clamps to max', () => {
      expect(clamp(15, 0, 10)).toBe(10);
    });

    it('handles edge cases', () => {
      expect(clamp(0, 0, 10)).toBe(0);
      expect(clamp(10, 0, 10)).toBe(10);
    });
  });

  describe('normalizeAngle', () => {
    it('returns angle in [0, 360)', () => {
      expect(normalizeAngle(0)).toBe(0);
      expect(normalizeAngle(90)).toBe(90);
      expect(normalizeAngle(359)).toBe(359);
    });

    it('wraps negative angles', () => {
      expect(normalizeAngle(-10)).toBeCloseTo(350);
      expect(normalizeAngle(-90)).toBeCloseTo(270);
      expect(normalizeAngle(-360)).toBeCloseTo(0);
    });

    it('wraps angles >= 360', () => {
      expect(normalizeAngle(360)).toBeCloseTo(0);
      expect(normalizeAngle(370)).toBeCloseTo(10);
      expect(normalizeAngle(720)).toBeCloseTo(0);
    });
  });

  describe('angleDifference', () => {
    it('computes difference for simple cases', () => {
      expect(angleDifference(0, 90)).toBe(90);
      expect(angleDifference(90, 0)).toBe(90);
      expect(angleDifference(0, 180)).toBe(180);
    });

    it('handles 0/360 wrapping', () => {
      expect(angleDifference(350, 10)).toBeCloseTo(20);
      expect(angleDifference(10, 350)).toBeCloseTo(20);
      expect(angleDifference(1, 359)).toBeCloseTo(2);
    });

    it('always returns 0-180', () => {
      expect(angleDifference(0, 0)).toBe(0);
      expect(angleDifference(0, 180)).toBe(180);
      expect(angleDifference(0, 270)).toBe(90);
    });

    it('handles negative angles', () => {
      expect(angleDifference(-10, 10)).toBeCloseTo(20);
    });
  });
});
