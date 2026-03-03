import { describe, it, expect } from 'vitest';
import { calculateRSS } from '../../../modules/propagation/rssCalculator.js';

describe('calculateRSS', () => {
  const defaultParams = {
    tx_power_dbm: 43,
    antenna_gain_dbi: 18,
    frequency_mhz: 900,
    hb_m: 50,
    hm_m: 1.5,
    distance_km: 2,
    environmentType: 'urban' as const,
    reliabilityPercent: 90 as const,
    additional_losses_db: 0,
    bearingToPoint: 120,
    sectorAzimuth: 120,
    beamwidth: 65,
  };

  it('calculates RSS for typical cell on-axis', () => {
    const result = calculateRSS(defaultParams);
    // RSS = 43 + 18 - PL - 0 + 0 - 8
    // PL should be ~130 dB for 900 MHz, 2 km, 50m
    // RSS ≈ 43 + 18 - 130 - 8 = -77 dBm (roughly)
    expect(result.rss_dbm).toBeGreaterThan(-100);
    expect(result.rss_dbm).toBeLessThan(-50);
  });

  it('returns all breakdown values', () => {
    const result = calculateRSS(defaultParams);
    expect(result.rss_dbm).toBeDefined();
    expect(result.rss_before_margin_dbm).toBeDefined();
    expect(result.pathLoss_dB).toBeDefined();
    expect(result.sectorGain_dB).toBeDefined();
    expect(result.fadeMargin_dB).toBeDefined();
    expect(result.model).toBeDefined();
    expect(result.confidenceChecks).toBeDefined();
  });

  it('rss = rss_before_margin - fadeMargin', () => {
    const result = calculateRSS(defaultParams);
    expect(result.rss_dbm).toBeCloseTo(result.rss_before_margin_dbm - result.fadeMargin_dB, 10);
  });

  it('fadeMargin is 8 dB at 90% reliability', () => {
    const result = calculateRSS(defaultParams);
    expect(result.fadeMargin_dB).toBe(8);
  });

  it('sectorGain is 0 when on-axis', () => {
    const result = calculateRSS(defaultParams);
    expect(result.sectorGain_dB).toBe(0);
  });

  it('reduces RSS when off-axis', () => {
    const onAxis = calculateRSS(defaultParams);
    const offAxis = calculateRSS({
      ...defaultParams,
      bearingToPoint: 200, // 80 deg offset from sector at 120
    });
    expect(offAxis.rss_dbm).toBeLessThan(onAxis.rss_dbm);
    expect(offAxis.sectorGain_dB).toBeLessThan(0);
  });

  it('reduces RSS with additional losses', () => {
    const noLoss = calculateRSS(defaultParams);
    const withLoss = calculateRSS({ ...defaultParams, additional_losses_db: 5 });
    expect(withLoss.rss_dbm).toBeCloseTo(noLoss.rss_dbm - 5, 10);
  });

  it('increases RSS with higher tx power', () => {
    const low = calculateRSS({ ...defaultParams, tx_power_dbm: 37 });
    const high = calculateRSS({ ...defaultParams, tx_power_dbm: 43 });
    expect(high.rss_dbm).toBeCloseTo(low.rss_dbm + 6, 10);
  });

  it('weaker at 50% vs 90% reliability (less conservative)', () => {
    const r90 = calculateRSS(defaultParams);
    const r50 = calculateRSS({ ...defaultParams, reliabilityPercent: 50 as const });
    // At 50%, no fade margin → RSS is higher (stronger)
    expect(r50.rss_dbm).toBeGreaterThan(r90.rss_dbm);
    expect(r50.rss_dbm - r90.rss_dbm).toBeCloseTo(8, 10); // 8 dB difference
  });

  it('uses clamped Hata model for low system antenna height at distance >= 200m', () => {
    const result = calculateRSS({ ...defaultParams, hb_m: 2 });
    // At 2 km distance with low height, engine uses clamped-Hata (not FSPL)
    expect(result.model).toBe('okumura-hata');
    expect(result.confidenceChecks.length).toBeGreaterThan(0);
    expect(result.confidenceChecks.some((c) => c.parameter === 'hb' && c.level === 'low')).toBe(true);
  });

  it('uses FSPL model for low system antenna height at very short distance', () => {
    const result = calculateRSS({ ...defaultParams, hb_m: 2, distance_km: 0.1 });
    expect(result.model).toBe('fspl');
  });

  it('produces weaker RSS for low antenna height than normal height', () => {
    const low = calculateRSS({ ...defaultParams, hb_m: 2 });
    const normal = calculateRSS(defaultParams); // hb_m: 50
    expect(low.rss_dbm).toBeLessThan(normal.rss_dbm);
  });
});
