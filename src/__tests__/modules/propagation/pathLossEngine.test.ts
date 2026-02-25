import { describe, it, expect } from 'vitest';
import { calculatePathLoss } from '../../../modules/propagation/pathLossEngine.js';

describe('calculatePathLoss', () => {
  it('selects Okumura-Hata for f < 1500 MHz', () => {
    const result = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 2,
      environmentType: 'urban',
    });
    expect(result.model).toBe('okumura-hata');
    expect(result.confidenceChecks).toHaveLength(0);
  });

  it('selects COST-231 for f >= 1500 MHz', () => {
    const result = calculatePathLoss({
      frequency_mhz: 1800,
      hb_m: 45,
      hm_m: 1.5,
      distance_km: 2,
      environmentType: 'urban',
    });
    expect(result.model).toBe('cost231');
  });

  it('falls back to FSPL for very low antenna height', () => {
    const result = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2, // CSS system height
      hm_m: 1.5,
      distance_km: 1,
      environmentType: 'urban',
    });
    expect(result.model).toBe('fspl');
    expect(result.confidenceChecks.length).toBeGreaterThan(0);
    expect(result.confidenceChecks[0].level).toBe('low');
  });

  it('falls back to FSPL for very short distance', () => {
    const result = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 0.1, // 100m
      environmentType: 'urban',
    });
    expect(result.model).toBe('fspl');
  });

  it('applies morphology correction for suburban', () => {
    const urban = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      environmentType: 'urban',
    });
    const suburban = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      environmentType: 'suburban',
    });
    // Suburban should have lower path loss
    expect(suburban.pathLoss_dB).toBeLessThan(urban.pathLoss_dB);
  });

  it('applies morphology correction for rural', () => {
    const urban = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      environmentType: 'urban',
    });
    const rural = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      environmentType: 'rural',
    });
    expect(rural.pathLoss_dB).toBeLessThan(urban.pathLoss_dB);
  });

  it('returns finite result for edge case parameters', () => {
    const result = calculatePathLoss({
      frequency_mhz: 150,
      hb_m: 30,
      hm_m: 1,
      distance_km: 1,
      environmentType: 'rural',
    });
    expect(isFinite(result.pathLoss_dB)).toBe(true);
  });
});
