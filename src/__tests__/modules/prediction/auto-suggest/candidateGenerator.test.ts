import { describe, it, expect } from 'vitest';
import {
  generateCandidates,
  getTopCandidates,
} from '../../../../modules/prediction/auto-suggest/candidateGenerator.js';
import type { Cell, SystemProfile, GeoPolygon } from '../../../../models/types.js';

describe('candidateGenerator', () => {
  // Small polygon for fast tests
  const polygon: GeoPolygon = {
    coordinates: [
      [
        [34.778, 32.073],
        [34.783, 32.073],
        [34.783, 32.078],
        [34.778, 32.078],
        [34.778, 32.073],
      ],
    ],
  };

  const cells: Cell[] = [
    {
      cell_id: 'CELL-T1',
      name: 'Test Cell 1',
      latitude: 32.075,
      longitude: 34.780,
      network: 'Cellcom',
      technology: '2G',
      frequency_mhz: 900,
      antenna_height_m: 40,
      tx_power_dbm: 43,
      antenna_gain_dbi: 15,
      mechanical_tilt: 2,
      electrical_tilt: 4,
      sectors: [
        {
          sector_id: 'CELL-T1-S1',
          azimuth_deg: 0,
          beamwidth_deg: 120,
          vertical_beamwidth_deg: 7,
        },
      ],
      qhyst_db: 4,
      qrxlevmin_dbm: -120,
    },
  ];

  const system: SystemProfile = {
    system_id: 'SYS-T1',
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

  it('generates candidate results', () => {
    const candidates = generateCandidates({
      polygon,
      targetPoint: { lat: 32.076, lng: 34.781 },
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
      candidateResolutionM: 500, // very coarse for speed
      analysisResolutionM: 500,
    });

    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates[0].score).toBeGreaterThanOrEqual(0);
    expect(candidates[0].score).toBeLessThanOrEqual(1);
    expect(candidates[0].statistics).toBeDefined();
    expect(candidates[0].position.lat).toBeDefined();
    expect(candidates[0].position.lng).toBeDefined();
  });

  it('returns candidates sorted by score descending', () => {
    const candidates = generateCandidates({
      polygon,
      targetPoint: { lat: 32.076, lng: 34.781 },
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
      candidateResolutionM: 500,
      analysisResolutionM: 500,
    });

    for (let i = 1; i < candidates.length; i++) {
      expect(candidates[i - 1].score).toBeGreaterThanOrEqual(
        candidates[i].score,
      );
    }
  });

  it('getTopCandidates returns at most N', () => {
    const candidates = generateCandidates({
      polygon,
      targetPoint: { lat: 32.076, lng: 34.781 },
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
      candidateResolutionM: 500,
      analysisResolutionM: 500,
    });

    const top3 = getTopCandidates(candidates, 3);
    expect(top3.length).toBeLessThanOrEqual(3);
  });

  it('includes distance to target', () => {
    const target = { lat: 32.076, lng: 34.781 };
    const candidates = generateCandidates({
      polygon,
      targetPoint: target,
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
      candidateResolutionM: 500,
      analysisResolutionM: 500,
    });

    for (const c of candidates) {
      expect(c.distance_to_target_km).toBeGreaterThanOrEqual(0);
    }
  });
});
