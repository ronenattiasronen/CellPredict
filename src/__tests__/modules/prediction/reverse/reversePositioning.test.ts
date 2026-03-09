import { describe, it, expect } from 'vitest';
import {
  calculateReversePositioning,
  reversePositioningSweep,
  reversePositioningSweepAsync,
} from '../../../../modules/prediction/reverse/reversePositioning.js';
import type { SystemProfile } from '../../../../models/types.js';

describe('reversePositioning', () => {
  const system: SystemProfile = {
    system_id: 'SYS-TEST',
    name: 'Test System',
    tx_power_dbm: 37,
    antenna_gain_dbi: 6,
    antenna_height_m: 2,
    frequency_mhz: 900,
    technology: '2G',
    beamwidth_deg: 360,
    azimuth_deg: null,
    qhyst_db: 6,
    sensitivity_dbm: -105,
    additional_losses_db: 3,
  };

  const params = {
    environmentType: 'urban' as const,
    reliabilityPercent: 90 as const,
    hm_m: 1.5,
  };

  describe('calculateReversePositioning', () => {
    it('calculates RSS at target from deployment position', () => {
      const result = calculateReversePositioning(
        { lat: 32.074, lng: 34.780 },
        { lat: 32.076, lng: 34.782 },
        system,
        params,
      );
      expect(result.rss_at_target_dbm).toBeLessThan(0);
      expect(isFinite(result.rss_at_target_dbm)).toBe(true);
    });

    it('produces weaker signal at greater distance', () => {
      const close = calculateReversePositioning(
        { lat: 32.075, lng: 34.780 },
        { lat: 32.076, lng: 34.780 },
        system,
        params,
      );
      const far = calculateReversePositioning(
        { lat: 32.070, lng: 34.780 },
        { lat: 32.076, lng: 34.780 },
        system,
        params,
      );
      expect(far.rss_at_target_dbm).toBeLessThan(close.rss_at_target_dbm);
    });

    it('generates confidence checks for low antenna height', () => {
      const result = calculateReversePositioning(
        { lat: 32.074, lng: 34.780 },
        { lat: 32.076, lng: 34.782 },
        system,
        params,
      );
      // System height is 2m → FSPL fallback → confidence check
      expect(result.confidenceChecks.length).toBeGreaterThan(0);
    });
  });

  describe('reversePositioningSweep', () => {
    it('returns results for each grid point', () => {
      const grid = [
        { lat: 32.074, lng: 34.780 },
        { lat: 32.075, lng: 34.780 },
        { lat: 32.076, lng: 34.780 },
      ];
      const results = reversePositioningSweep(
        grid,
        { lat: 32.076, lng: 34.782 },
        system,
        params,
      );
      expect(results).toHaveLength(3);
      expect(results[0].system_rss_dbm).toBeDefined();
    });
  });

  describe('reversePositioningSweepAsync', () => {
    const grid = [
      { lat: 32.074, lng: 34.780 },
      { lat: 32.075, lng: 34.780 },
      { lat: 32.076, lng: 34.780 },
      { lat: 32.077, lng: 34.780 },
      { lat: 32.078, lng: 34.780 },
    ];
    const target = { lat: 32.076, lng: 34.782 };

    it('produces same results as sync sweep', async () => {
      const syncResults = reversePositioningSweep(grid, target, system, params);
      const asyncResults = await reversePositioningSweepAsync(grid, target, system, params);

      expect(asyncResults).toHaveLength(syncResults.length);
      for (let i = 0; i < syncResults.length; i++) {
        expect(asyncResults[i].system_rss_dbm).toBe(syncResults[i].system_rss_dbm);
        expect(asyncResults[i].lat).toBe(syncResults[i].lat);
        expect(asyncResults[i].lng).toBe(syncResults[i].lng);
        expect(asyncResults[i].confidence).toBe(syncResults[i].confidence);
      }
    });

    it('reports monotonically increasing progress ending at 100', async () => {
      const progressValues: number[] = [];
      await reversePositioningSweepAsync(
        grid, target, system, params,
        undefined,
        (percent) => progressValues.push(percent),
        2, // small chunk size to get multiple progress reports
      );

      expect(progressValues.length).toBeGreaterThan(0);
      // Last value should be 100
      expect(progressValues[progressValues.length - 1]).toBe(100);
      // Values should be monotonically increasing
      for (let i = 1; i < progressValues.length; i++) {
        expect(progressValues[i]).toBeGreaterThanOrEqual(progressValues[i - 1]);
      }
    });

    it('handles empty grid', async () => {
      const results = await reversePositioningSweepAsync([], target, system, params);
      expect(results).toHaveLength(0);
    });
  });
});
