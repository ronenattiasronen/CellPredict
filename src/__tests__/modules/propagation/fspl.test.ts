import { describe, it, expect } from 'vitest';
import { fsplPathLoss, fsplWithMargin } from '../../../modules/propagation/fspl.js';

describe('fspl', () => {
  describe('fsplPathLoss', () => {
    it('calculates FSPL for 1000m at 900 MHz', () => {
      // FSPL = 20*log10(1000) + 20*log10(900) - 27.55
      // = 60 + 59.08 - 27.55 = 91.53
      const result = fsplPathLoss(1000, 900);
      expect(result).toBeCloseTo(91.53, 1);
    });

    it('calculates FSPL for 100m at 900 MHz', () => {
      // FSPL = 20*log10(100) + 20*log10(900) - 27.55
      // = 40 + 59.08 - 27.55 = 71.53
      const result = fsplPathLoss(100, 900);
      expect(result).toBeCloseTo(71.53, 1);
    });

    it('increases by ~6 dB when distance doubles', () => {
      const pl500 = fsplPathLoss(500, 900);
      const pl1000 = fsplPathLoss(1000, 900);
      expect(pl1000 - pl500).toBeCloseTo(6.02, 0);
    });

    it('increases by ~6 dB when frequency doubles', () => {
      const pl900 = fsplPathLoss(1000, 900);
      const pl1800 = fsplPathLoss(1000, 1800);
      expect(pl1800 - pl900).toBeCloseTo(6.02, 0);
    });

    it('handles very small distance (clamped to 1m)', () => {
      const result = fsplPathLoss(0.5, 900);
      expect(isFinite(result)).toBe(true);
    });
  });

  describe('fsplWithMargin', () => {
    it('adds 12 dB for urban', () => {
      const base = fsplPathLoss(1000, 900);
      const withMargin = fsplWithMargin(1000, 900, 'urban');
      expect(withMargin).toBeCloseTo(base + 12, 5);
    });

    it('adds 12 dB for dense_urban', () => {
      const base = fsplPathLoss(1000, 900);
      const withMargin = fsplWithMargin(1000, 900, 'dense_urban');
      expect(withMargin).toBeCloseTo(base + 12, 5);
    });

    it('adds 8 dB for suburban', () => {
      const base = fsplPathLoss(1000, 900);
      const withMargin = fsplWithMargin(1000, 900, 'suburban');
      expect(withMargin).toBeCloseTo(base + 8, 5);
    });

    it('adds 3 dB for rural', () => {
      const base = fsplPathLoss(1000, 900);
      const withMargin = fsplWithMargin(1000, 900, 'rural');
      expect(withMargin).toBeCloseTo(base + 3, 5);
    });
  });
});
