import { describe, it, expect } from 'vitest';
import { checkValidity } from '../../../modules/confidence/validityChecker.js';

describe('checkValidity', () => {
  it('returns empty array when all parameters are in range', () => {
    const checks = checkValidity({
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      frequency_mhz: 900,
    });
    expect(checks).toHaveLength(0);
  });

  it('flags low antenna height as medium confidence', () => {
    const checks = checkValidity({
      hb_m: 25, // below 30m
      hm_m: 1.5,
      distance_km: 5,
      frequency_mhz: 900,
    });
    expect(checks).toHaveLength(1);
    expect(checks[0].parameter).toBe('hb');
    expect(checks[0].level).toBe('medium');
  });

  it('flags very low antenna height as low confidence', () => {
    const checks = checkValidity({
      hb_m: 3, // below critical 10m
      hm_m: 1.5,
      distance_km: 5,
      frequency_mhz: 900,
    });
    const hbCheck = checks.find((c) => c.parameter === 'hb');
    expect(hbCheck).toBeDefined();
    expect(hbCheck!.level).toBe('low');
  });

  it('flags short distance as medium confidence', () => {
    const checks = checkValidity({
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 0.5, // below 1km
      frequency_mhz: 900,
    });
    const dCheck = checks.find((c) => c.parameter === 'd');
    expect(dCheck).toBeDefined();
    expect(dCheck!.level).toBe('medium');
  });

  it('flags very short distance as low confidence', () => {
    const checks = checkValidity({
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 0.1, // below critical 200m
      frequency_mhz: 900,
    });
    const dCheck = checks.find((c) => c.parameter === 'd');
    expect(dCheck).toBeDefined();
    expect(dCheck!.level).toBe('low');
  });

  it('flags high frequency as medium confidence', () => {
    const checks = checkValidity({
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      frequency_mhz: 2600, // above 2000
    });
    const fCheck = checks.find((c) => c.parameter === 'f');
    expect(fCheck).toBeDefined();
    expect(fCheck!.level).toBe('medium');
  });

  it('flags very high frequency as low confidence', () => {
    const checks = checkValidity({
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      frequency_mhz: 3500, // above critical 3000
    });
    const fCheck = checks.find((c) => c.parameter === 'f');
    expect(fCheck).toBeDefined();
    expect(fCheck!.level).toBe('low');
  });

  it('can return multiple checks', () => {
    const checks = checkValidity({
      hb_m: 5, // low
      hm_m: 1.5,
      distance_km: 0.1, // low
      frequency_mhz: 2600, // medium
    });
    expect(checks.length).toBeGreaterThanOrEqual(3);
  });

  it('does not flag hm in normal range', () => {
    const checks = checkValidity({
      hb_m: 50,
      hm_m: 1.5,
      distance_km: 5,
      frequency_mhz: 900,
    });
    const hmCheck = checks.find((c) => c.parameter === 'hm');
    expect(hmCheck).toBeUndefined();
  });
});
