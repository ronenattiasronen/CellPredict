import { describe, it, expect } from 'vitest';
import { findServingCell, MAX_NEIGHBORS } from '../../../../modules/prediction/serving-cell/servingCellFinder.js';
import type { Cell } from '../../../../models/types.js';

describe('findServingCell', () => {
  // Two simple cells
  const cells: Cell[] = [
    {
      cell_id: 'CELL-A',
      name: 'Cell A',
      latitude: 32.075,
      longitude: 34.780,
      network: 'Cellcom',
      technology: '4G',
      frequency_mhz: 1800,
      antenna_height_m: 45,
      tx_power_dbm: 43,
      antenna_gain_dbi: 18,
      mechanical_tilt: 2,
      electrical_tilt: 4,
      sectors: [
        { sector_id: 'CELL-A-S1', azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
        { sector_id: 'CELL-A-S2', azimuth_deg: 120, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
        { sector_id: 'CELL-A-S3', azimuth_deg: 240, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      ],
      qhyst_db: 4,
      qrxlevmin_dbm: -120,
    },
    {
      cell_id: 'CELL-B',
      name: 'Cell B',
      latitude: 32.085,
      longitude: 34.790,
      network: 'Partner',
      technology: '4G',
      frequency_mhz: 1800,
      antenna_height_m: 40,
      tx_power_dbm: 43,
      antenna_gain_dbi: 17,
      mechanical_tilt: 3,
      electrical_tilt: 5,
      sectors: [
        { sector_id: 'CELL-B-S1', azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
        { sector_id: 'CELL-B-S2', azimuth_deg: 120, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
        { sector_id: 'CELL-B-S3', azimuth_deg: 240, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      ],
      qhyst_db: 4,
      qrxlevmin_dbm: -120,
    },
  ];

  const params = {
    environmentType: 'urban' as const,
    reliabilityPercent: 90 as const,
    hm_m: 1.5,
  };

  it('returns a serving cell', () => {
    const result = findServingCell({ lat: 32.078, lng: 34.783 }, cells, params);
    expect(result.serving_cell_id).toBeTruthy();
    expect(result.serving_cell_rss_dbm).toBeLessThan(0);
    expect(result.serving_cell_rss_dbm).toBeGreaterThan(-150);
  });

  it('selects the closer cell when near CELL-A', () => {
    // Point very close to CELL-A
    const result = findServingCell({ lat: 32.0755, lng: 34.781 }, cells, params);
    expect(result.serving_cell_id).toBe('CELL-A');
  });

  it('has neighboring cells', () => {
    const result = findServingCell({ lat: 32.078, lng: 34.783 }, cells, params);
    expect(result.neighboring_cells.length).toBeGreaterThan(0);
  });

  it('handles empty cells array', () => {
    const result = findServingCell({ lat: 32.078, lng: 34.783 }, [], params);
    expect(result.serving_cell_id).toBe('');
    expect(result.serving_cell_rss_dbm).toBe(-Infinity);
  });

  it('returns confidence level', () => {
    const result = findServingCell({ lat: 32.078, lng: 34.783 }, cells, params);
    expect(['high', 'medium', 'low']).toContain(result.confidence);
  });

  it('caps neighboring cells at MAX_NEIGHBORS', () => {
    // Create 20 cells (×3 sectors = 60 total sector-results, minus 1 serving = 59)
    const manyCells: Cell[] = Array.from({ length: 20 }, (_, i) => ({
      cell_id: `CELL-${i}`,
      name: `Cell ${i}`,
      latitude: 32.070 + i * 0.002,
      longitude: 34.775 + i * 0.002,
      network: 'Cellcom',
      technology: '4G' as const,
      frequency_mhz: 1800,
      antenna_height_m: 40,
      tx_power_dbm: 43,
      antenna_gain_dbi: 18,
      mechanical_tilt: 2,
      electrical_tilt: 4,
      sectors: [
        { sector_id: `CELL-${i}-S1`, azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
        { sector_id: `CELL-${i}-S2`, azimuth_deg: 120, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
        { sector_id: `CELL-${i}-S3`, azimuth_deg: 240, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      ],
      qhyst_db: 4,
      qrxlevmin_dbm: -120,
    }));

    const result = findServingCell({ lat: 32.080, lng: 34.785 }, manyCells, params);

    // Without cap: 20×3 - 1 = 59 neighbors. With cap: MAX_NEIGHBORS
    expect(result.neighboring_cells.length).toBeLessThanOrEqual(MAX_NEIGHBORS);
    expect(result.neighboring_cells.length).toBe(MAX_NEIGHBORS);
  });

  it('returns neighbors sorted by strongest RSS first', () => {
    const result = findServingCell({ lat: 32.078, lng: 34.783 }, cells, params);
    if (result.neighboring_cells.length > 1) {
      for (let i = 1; i < result.neighboring_cells.length; i++) {
        expect(result.neighboring_cells[i].rss_dbm).toBeLessThanOrEqual(
          result.neighboring_cells[i - 1].rss_dbm,
        );
      }
    }
  });
});
