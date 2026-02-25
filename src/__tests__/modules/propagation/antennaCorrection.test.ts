import { describe, it, expect } from 'vitest';
import { calculateAhm } from '../../../modules/propagation/antennaCorrection.js';

describe('calculateAhm', () => {
  describe('dense urban formula', () => {
    it('calculates a(hm) for dense urban, f=900, hm=1.5', () => {
      // a(hm) = 3.2 * (log10(11.75 * 1.5))^2 - 4.97
      // = 3.2 * (log10(17.625))^2 - 4.97
      // = 3.2 * (1.2461)^2 - 4.97
      // = 3.2 * 1.5528 - 4.97
      // = 4.969 - 4.97 ≈ -0.001
      const result = calculateAhm(900, 1.5, 'dense_urban');
      expect(result).toBeCloseTo(0, 0);
    });

    it('calculates a(hm) for dense urban, f=1800, hm=1.5', () => {
      const result = calculateAhm(1800, 1.5, 'dense_urban');
      // Same formula regardless of frequency (only depends on hm for dense urban)
      expect(result).toBeCloseTo(0, 0);
    });

    it('increases with mobile height', () => {
      const ahm1 = calculateAhm(900, 1.5, 'dense_urban');
      const ahm5 = calculateAhm(900, 5, 'dense_urban');
      expect(ahm5).toBeGreaterThan(ahm1);
    });
  });

  describe('urban/suburban/rural formula', () => {
    it('calculates a(hm) for urban, f=900, hm=1.5', () => {
      // a(hm) = (1.1*log10(900) - 0.7)*1.5 - (1.56*log10(900) - 0.8)
      // = (1.1*2.9542 - 0.7)*1.5 - (1.56*2.9542 - 0.8)
      // = (3.2496 - 0.7)*1.5 - (4.6086 - 0.8)
      // = 2.5496*1.5 - 3.8086
      // = 3.8244 - 3.8086 = 0.0158
      const result = calculateAhm(900, 1.5, 'urban');
      expect(result).toBeCloseTo(0.016, 1);
    });

    it('uses same formula for suburban and rural', () => {
      const urban = calculateAhm(900, 1.5, 'urban');
      const suburban = calculateAhm(900, 1.5, 'suburban');
      const rural = calculateAhm(900, 1.5, 'rural');
      expect(suburban).toBeCloseTo(urban, 5);
      expect(rural).toBeCloseTo(urban, 5);
    });

    it('varies with frequency', () => {
      const ahm900 = calculateAhm(900, 1.5, 'urban');
      const ahm1800 = calculateAhm(1800, 1.5, 'urban');
      // Values differ, but both small for hm=1.5. Check they're not identical.
      expect(ahm900).not.toBe(ahm1800);
      // With higher hm, the difference is more pronounced
      const ahm900_h5 = calculateAhm(900, 5, 'urban');
      const ahm1800_h5 = calculateAhm(1800, 5, 'urban');
      expect(Math.abs(ahm900_h5 - ahm1800_h5)).toBeGreaterThan(0.1);
    });
  });
});
