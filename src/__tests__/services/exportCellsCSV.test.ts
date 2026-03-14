import { describe, it, expect } from 'vitest';
import { exportCellsCSV } from '../../services/exportService.js';
import type { Cell } from '../../models/types.js';

const SAMPLE_CELL: Cell = {
  cell_id: 'TEST-001',
  name: 'Test Cell',
  latitude: 32.074100,
  longitude: 34.792200,
  network: 'Cellcom',
  technology: '4G',
  frequency_mhz: 1800,
  antenna_height_m: 45,
  tx_power_dbm: 43,
  antenna_gain_dbi: 18,
  mechanical_tilt: 3,
  electrical_tilt: 5,
  qhyst_db: 4,
  qrxlevmin_dbm: -120,
  sectors: [
    { sector_id: 'TEST-001-S1', azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
    { sector_id: 'TEST-001-S2', azimuth_deg: 120, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
    { sector_id: 'TEST-001-S3', azimuth_deg: 240, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
  ],
};

describe('exportCellsCSV', () => {
  it('produces CSV with correct header row', () => {
    const csv = exportCellsCSV([]);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('cell_id');
    expect(lines[0]).toContain('sector1_id');
    expect(lines[0]).toContain('sector3_vbeamwidth');
    // Should have 27 columns (including elevation_m)
    expect(lines[0].split(',').length).toBe(27);
  });

  it('exports a single cell correctly', () => {
    const csv = exportCellsCSV([SAMPLE_CELL]);
    const lines = csv.split('\n');
    expect(lines.length).toBe(2); // header + 1 row

    const values = lines[1].split(',');
    expect(values[0]).toBe('TEST-001');
    expect(values[1]).toBe('Test Cell');
    expect(values[2]).toBe('32.074100');
    expect(values[3]).toBe('34.792200');
    expect(values[4]).toBe('Cellcom');
    expect(values[5]).toBe('4G');
    expect(values[6]).toBe('1800');
  });

  it('flattens sectors into columns', () => {
    const csv = exportCellsCSV([SAMPLE_CELL]);
    const values = csv.split('\n')[1].split(',');
    // sector1 (shifted +1 due to elevation_m column)
    expect(values[15]).toBe('TEST-001-S1');
    expect(values[16]).toBe('0');
    expect(values[17]).toBe('65');
    expect(values[18]).toBe('7');
    // sector2
    expect(values[19]).toBe('TEST-001-S2');
    expect(values[20]).toBe('120');
    // sector3
    expect(values[23]).toBe('TEST-001-S3');
    expect(values[24]).toBe('240');
  });

  it('handles cells with fewer than 3 sectors', () => {
    const cell: Cell = {
      ...SAMPLE_CELL,
      sectors: [
        { sector_id: 'S1', azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      ],
    };
    const csv = exportCellsCSV([cell]);
    const values = csv.split('\n')[1].split(',');
    expect(values[15]).toBe('S1');
    expect(values[19]).toBe(''); // sector2 empty
    expect(values[23]).toBe(''); // sector3 empty
  });

  it('exports multiple cells', () => {
    const cells = [SAMPLE_CELL, { ...SAMPLE_CELL, cell_id: 'TEST-002', name: 'Cell 2' }];
    const csv = exportCellsCSV(cells);
    const lines = csv.split('\n');
    expect(lines.length).toBe(3); // header + 2 rows
  });
});
