import { describe, it, expect } from 'vitest';
import { okumuraHataPathLoss } from '../../../modules/propagation/okumuraHata.js';

describe('okumuraHataPathLoss', () => {
  const defaultParams = {
    frequency_mhz: 900,
    hb_m: 50,
    hm_m: 1.5,
    distance_km: 2,
    environmentType: 'urban' as const,
  };

  it('calculates path loss for typical urban parameters', () => {
    const result = okumuraHataPathLoss(defaultParams);
    // PL should be in a reasonable range for 900 MHz, 2 km, 50m antenna
    expect(result.pathLoss_dB).toBeGreaterThan(100);
    expect(result.pathLoss_dB).toBeLessThan(160);
    expect(result.confidenceChecks).toHaveLength(0); // all in range
  });

  it('increases path loss with distance', () => {
    const pl1 = okumuraHataPathLoss({ ...defaultParams, distance_km: 1 });
    const pl5 = okumuraHataPathLoss({ ...defaultParams, distance_km: 5 });
    expect(pl5.pathLoss_dB).toBeGreaterThan(pl1.pathLoss_dB);
  });

  it('increases path loss with frequency', () => {
    const pl900 = okumuraHataPathLoss({ ...defaultParams, frequency_mhz: 900 });
    const pl1500 = okumuraHataPathLoss({ ...defaultParams, frequency_mhz: 1500 });
    expect(pl1500.pathLoss_dB).toBeGreaterThan(pl900.pathLoss_dB);
  });

  it('decreases path loss with antenna height', () => {
    const pl30 = okumuraHataPathLoss({ ...defaultParams, hb_m: 30 });
    const pl100 = okumuraHataPathLoss({ ...defaultParams, hb_m: 100 });
    expect(pl100.pathLoss_dB).toBeLessThan(pl30.pathLoss_dB);
  });

  it('generates confidence check for low antenna height', () => {
    const result = okumuraHataPathLoss({ ...defaultParams, hb_m: 25 });
    expect(result.confidenceChecks.length).toBeGreaterThan(0);
    expect(result.confidenceChecks[0].parameter).toBe('hb');
    expect(result.confidenceChecks[0].level).toBe('medium');
  });

  it('generates low confidence for very low antenna height', () => {
    const result = okumuraHataPathLoss({ ...defaultParams, hb_m: 5 });
    const hbCheck = result.confidenceChecks.find((c) => c.parameter === 'hb');
    expect(hbCheck).toBeDefined();
    expect(hbCheck!.level).toBe('low');
  });

  it('generates confidence check for short distance', () => {
    const result = okumuraHataPathLoss({ ...defaultParams, distance_km: 0.5 });
    const dCheck = result.confidenceChecks.find((c) => c.parameter === 'd');
    expect(dCheck).toBeDefined();
  });

  it('handles very small distance without crashing', () => {
    const result = okumuraHataPathLoss({ ...defaultParams, distance_km: 0.01 });
    expect(isFinite(result.pathLoss_dB)).toBe(true);
  });
});
