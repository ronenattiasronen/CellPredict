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

  it('uses clamped Hata for low antenna height at distance >= 200m', () => {
    const result = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2, // CSS system height
      hm_m: 1.5,
      distance_km: 1,
      environmentType: 'urban',
    });
    // At >= 200m distance, low heights use clamped-Hata (not FSPL)
    expect(result.model).toBe('okumura-hata');
    expect(result.confidenceChecks.length).toBeGreaterThan(0);
    expect(result.confidenceChecks.some((c) => c.parameter === 'hb' && c.level === 'low')).toBe(true);
    // Path loss should be realistic for urban at 1km (> 100 dB)
    expect(result.pathLoss_dB).toBeGreaterThan(100);
  });

  it('uses FSPL for low antenna height at very short distance', () => {
    const result = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2, // CSS system height
      hm_m: 1.5,
      distance_km: 0.1, // 100m — below 200m threshold
      environmentType: 'urban',
    });
    expect(result.model).toBe('fspl');
  });

  it('produces higher path loss for low height than normal height at same distance', () => {
    const lowHeight = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2,
      hm_m: 1.5,
      distance_km: 3,
      environmentType: 'urban',
    });
    const normalHeight = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 3,
      environmentType: 'urban',
    });
    expect(lowHeight.pathLoss_dB).toBeGreaterThan(normalHeight.pathLoss_dB);
  });

  it('low-height penalty increases with distance', () => {
    const at1km = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2,
      hm_m: 1.5,
      distance_km: 1,
      environmentType: 'urban',
    });
    const at5km = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2,
      hm_m: 1.5,
      distance_km: 5,
      environmentType: 'urban',
    });
    const normal1 = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 1,
      environmentType: 'urban',
    });
    const normal5 = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      environmentType: 'urban',
    });
    // Low-height delta should be larger than normal-height delta
    const lowDelta = at5km.pathLoss_dB - at1km.pathLoss_dB;
    const normalDelta = normal5.pathLoss_dB - normal1.pathLoss_dB;
    expect(lowDelta).toBeGreaterThan(normalDelta);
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

  it('clamps low-height penalty at 20 km — penalty does not grow beyond', () => {
    const at20km = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2,
      hm_m: 1.5,
      distance_km: 20,
      environmentType: 'urban',
    });
    const at100km = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2,
      hm_m: 1.5,
      distance_km: 100,
      environmentType: 'urban',
    });
    // The base Hata grows with distance, but the low-height PENALTY should NOT
    // grow beyond what it is at 20 km. So the difference should be modest
    // (only the base model extrapolation), not 100+ dB from the penalty.
    const basePLDiff = at100km.pathLoss_dB - at20km.pathLoss_dB;
    // Before fix: penalty alone at 100km adds ~148 dB extra → diff would be 150+
    // After fix: penalty is clamped, diff comes only from base model extrapolation (~25 dB)
    expect(basePLDiff).toBeLessThan(50);
  });

  it('keeps path loss realistic at extreme distances with low antenna', () => {
    const result = calculatePathLoss({
      frequency_mhz: 900,
      hb_m: 2,
      hm_m: 1.5,
      distance_km: 100,
      environmentType: 'urban',
    });
    // With penalty clamped at 20 km, max penalty ≈ 35 dB for 2m antenna
    // Total path loss should be reasonable, not 300+ dB
    expect(result.pathLoss_dB).toBeLessThan(250);
    expect(isFinite(result.pathLoss_dB)).toBe(true);
  });
});
