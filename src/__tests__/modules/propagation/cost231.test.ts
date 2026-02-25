import { describe, it, expect } from 'vitest';
import { cost231PathLoss } from '../../../modules/propagation/cost231.js';

describe('cost231PathLoss', () => {
  const defaultParams = {
    frequency_mhz: 1800,
    hb_m: 45,
    hm_m: 1.5,
    distance_km: 2,
    environmentType: 'urban' as const,
  };

  it('calculates path loss for typical 4G parameters', () => {
    const result = cost231PathLoss(defaultParams);
    expect(result.pathLoss_dB).toBeGreaterThan(100);
    expect(result.pathLoss_dB).toBeLessThan(180);
    expect(result.confidenceChecks).toHaveLength(0);
  });

  it('applies C_m = 3.0 for urban', () => {
    const urban = cost231PathLoss({ ...defaultParams, environmentType: 'urban' });
    const suburban = cost231PathLoss({ ...defaultParams, environmentType: 'suburban' });
    // Urban should have 3 dB more path loss from C_m
    expect(urban.pathLoss_dB).toBeCloseTo(suburban.pathLoss_dB + 3, 0);
  });

  it('applies C_m = 3.0 for dense_urban', () => {
    const denseUrban = cost231PathLoss({ ...defaultParams, environmentType: 'dense_urban' });
    const rural = cost231PathLoss({ ...defaultParams, environmentType: 'rural' });
    // Dense urban has C_m=3.0 and different a(hm); rural has C_m=0
    // The difference should be approximately 3 + a(hm) difference
    expect(denseUrban.pathLoss_dB).toBeGreaterThan(rural.pathLoss_dB);
  });

  it('increases with distance', () => {
    const pl1 = cost231PathLoss({ ...defaultParams, distance_km: 1 });
    const pl5 = cost231PathLoss({ ...defaultParams, distance_km: 5 });
    expect(pl5.pathLoss_dB).toBeGreaterThan(pl1.pathLoss_dB);
  });

  it('generates confidence check for out-of-range frequency', () => {
    const result = cost231PathLoss({ ...defaultParams, frequency_mhz: 2500 });
    const fCheck = result.confidenceChecks.find((c) => c.parameter === 'f');
    expect(fCheck).toBeDefined();
  });
});
