import { describe, it, expect } from 'vitest';
import { estimateMaxRange } from '../../../modules/propagation/rangeEstimator.js';

describe('estimateMaxRange', () => {
  it('returns a positive range for typical system parameters', () => {
    const range = estimateMaxRange({
      tx_power_dbm: 37,
      antenna_gain_dbi: 6,
      frequency_mhz: 900,
      sensitivity_dbm: -105,
      environmentType: 'urban',
    });
    expect(range).toBeGreaterThan(0);
    expect(range).toBeLessThanOrEqual(5); // urban cap
  });

  it('returns larger range for higher power', () => {
    const rangeLow = estimateMaxRange({
      tx_power_dbm: 20,
      antenna_gain_dbi: 0,
      frequency_mhz: 1800,
      sensitivity_dbm: -90,
      environmentType: 'urban',
    });
    const rangeHigh = estimateMaxRange({
      tx_power_dbm: 40,
      antenna_gain_dbi: 0,
      frequency_mhz: 1800,
      sensitivity_dbm: -90,
      environmentType: 'urban',
    });
    expect(rangeHigh).toBeGreaterThan(rangeLow);
  });

  it('returns larger range for lower frequency', () => {
    const range900 = estimateMaxRange({
      tx_power_dbm: 30,
      antenna_gain_dbi: 0,
      frequency_mhz: 900,
      sensitivity_dbm: -90,
      environmentType: 'urban',
    });
    const range3500 = estimateMaxRange({
      tx_power_dbm: 30,
      antenna_gain_dbi: 0,
      frequency_mhz: 3500,
      sensitivity_dbm: -90,
      environmentType: 'urban',
    });
    expect(range900).toBeGreaterThan(range3500);
  });

  it('respects environment-specific caps', () => {
    const urbanRange = estimateMaxRange({
      tx_power_dbm: 60,
      antenna_gain_dbi: 20,
      frequency_mhz: 900,
      sensitivity_dbm: -130,
      environmentType: 'urban',
    });
    const ruralRange = estimateMaxRange({
      tx_power_dbm: 60,
      antenna_gain_dbi: 20,
      frequency_mhz: 900,
      sensitivity_dbm: -130,
      environmentType: 'rural',
    });
    expect(urbanRange).toBeLessThanOrEqual(5);
    expect(ruralRange).toBeLessThanOrEqual(12);
  });

  it('returns at least 0.5 km minimum', () => {
    const range = estimateMaxRange({
      tx_power_dbm: 10, // very low
      antenna_gain_dbi: 0,
      frequency_mhz: 3500,
      sensitivity_dbm: -50,
      environmentType: 'dense_urban',
    });
    expect(range).toBeGreaterThanOrEqual(0.5);
  });

  it('returns realistic urban range for CSS system (low antenna)', () => {
    const range = estimateMaxRange({
      tx_power_dbm: 37,
      antenna_gain_dbi: 6,
      frequency_mhz: 900,
      sensitivity_dbm: -105,
      environmentType: 'urban',
      antenna_height_m: 2, // CSS system height
    });
    expect(range).toBeGreaterThan(0.5);
    expect(range).toBeLessThanOrEqual(5); // urban cap
  });
});
