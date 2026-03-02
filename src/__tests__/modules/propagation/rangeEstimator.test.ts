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
    expect(range).toBeLessThanOrEqual(20);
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

  it('caps range at 20 km maximum', () => {
    const range = estimateMaxRange({
      tx_power_dbm: 60, // unrealistically high
      antenna_gain_dbi: 20,
      frequency_mhz: 100,
      sensitivity_dbm: -130,
      environmentType: 'rural',
    });
    expect(range).toBeLessThanOrEqual(20);
  });

  it('returns at least 1 km minimum', () => {
    const range = estimateMaxRange({
      tx_power_dbm: 10, // very low
      antenna_gain_dbi: 0,
      frequency_mhz: 3500,
      sensitivity_dbm: -50,
      environmentType: 'dense_urban',
    });
    expect(range).toBeGreaterThanOrEqual(1);
  });
});
