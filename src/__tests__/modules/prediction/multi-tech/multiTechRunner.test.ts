import { describe, it, expect } from 'vitest';
import { runMultiTech } from '../../../../modules/prediction/multi-tech/multiTechRunner.js';
import type { Cell, SystemProfile, GeoPoint } from '../../../../models/types.js';

describe('multiTechRunner', () => {
  const grid: GeoPoint[] = [
    { lat: 32.074, lng: 34.780 },
    { lat: 32.075, lng: 34.780 },
    { lat: 32.076, lng: 34.780 },
  ];

  const target: GeoPoint = { lat: 32.076, lng: 34.782 };

  const cells: Cell[] = [
    {
      cell_id: 'CELL-2G',
      name: '2G Cell',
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
        { sector_id: 'CELL-2G-S1', azimuth_deg: 0, beamwidth_deg: 120, vertical_beamwidth_deg: 7 },
      ],
      qhyst_db: 4,
      qrxlevmin_dbm: -120,
    },
    {
      cell_id: 'CELL-4G',
      name: '4G Cell',
      latitude: 32.076,
      longitude: 34.781,
      network: 'Partner',
      technology: '4G',
      frequency_mhz: 1800,
      antenna_height_m: 45,
      tx_power_dbm: 43,
      antenna_gain_dbi: 18,
      mechanical_tilt: 2,
      electrical_tilt: 4,
      sectors: [
        { sector_id: 'CELL-4G-S1', azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      ],
      qhyst_db: 4,
      qrxlevmin_dbm: -120,
    },
  ];

  const system: SystemProfile = {
    system_id: 'SYS-T',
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

  it('returns results per technology', () => {
    const result = runMultiTech({
      grid,
      targetPoint: target,
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
    });

    expect(result.techResults.length).toBeGreaterThan(0);
    for (const tr of result.techResults) {
      expect(['2G', '3G', '4G']).toContain(tr.technology);
      expect(tr.results.length).toBe(3); // 3 grid points
      expect(tr.statistics).toBeDefined();
    }
  });

  it('identifies best technology', () => {
    const result = runMultiTech({
      grid,
      targetPoint: target,
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
    });

    expect(result.bestTechnology).toBeTruthy();
    expect(['2G', '3G', '4G']).toContain(result.bestTechnology);
  });

  it('skips technologies with no cells', () => {
    const result = runMultiTech({
      grid,
      targetPoint: target,
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
      technologies: ['2G', '3G', '4G'],
    });

    // No 3G cells defined → should skip 3G
    const techs = result.techResults.map((r) => r.technology);
    expect(techs).not.toContain('3G');
    expect(techs).toContain('2G');
    expect(techs).toContain('4G');
  });

  it('handles empty grid', () => {
    const result = runMultiTech({
      grid: [],
      targetPoint: target,
      cells,
      system,
      environmentType: 'urban',
      reliabilityPercent: 90,
      hm_m: 1.5,
    });

    for (const tr of result.techResults) {
      expect(tr.results).toHaveLength(0);
    }
  });
});
