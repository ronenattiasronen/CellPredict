import { describe, it, expect } from 'vitest';
import { parseCSV, generateCSVTemplate } from '../../services/csvImportService.js';

const HEADER =
  'cell_id,name,latitude,longitude,network,technology,frequency_mhz,' +
  'antenna_height_m,tx_power_dbm,antenna_gain_dbi,mechanical_tilt,electrical_tilt,' +
  'qhyst_db,qrxlevmin_dbm,' +
  'sector1_id,sector1_azimuth,sector1_beamwidth,sector1_vbeamwidth,' +
  'sector2_id,sector2_azimuth,sector2_beamwidth,sector2_vbeamwidth,' +
  'sector3_id,sector3_azimuth,sector3_beamwidth,sector3_vbeamwidth';

function makeRow(overrides: Record<string, string> = {}): string {
  const defaults: Record<string, string> = {
    cell_id: 'CELL-1',
    name: 'Test Cell',
    latitude: '32.075',
    longitude: '34.780',
    network: 'Cellcom',
    technology: '4G',
    frequency_mhz: '1800',
    antenna_height_m: '45',
    tx_power_dbm: '43',
    antenna_gain_dbi: '18',
    mechanical_tilt: '2',
    electrical_tilt: '4',
    qhyst_db: '4',
    qrxlevmin_dbm: '-120',
    sector1_id: 'CELL-1-S1',
    sector1_azimuth: '0',
    sector1_beamwidth: '65',
    sector1_vbeamwidth: '7',
    sector2_id: 'CELL-1-S2',
    sector2_azimuth: '120',
    sector2_beamwidth: '65',
    sector2_vbeamwidth: '7',
    sector3_id: 'CELL-1-S3',
    sector3_azimuth: '240',
    sector3_beamwidth: '65',
    sector3_vbeamwidth: '7',
  };
  const merged = { ...defaults, ...overrides };
  const cols = HEADER.split(',');
  return cols.map((col) => merged[col] ?? '').join(',');
}

describe('csvImportService', () => {
  describe('parseCSV', () => {
    it('parses a valid single-row CSV', () => {
      const csv = HEADER + '\n' + makeRow();
      const result = parseCSV(csv);
      expect(result.errors).toHaveLength(0);
      expect(result.cells).toHaveLength(1);
      const cell = result.cells[0];
      expect(cell.cell_id).toBe('CELL-1');
      expect(cell.name).toBe('Test Cell');
      expect(cell.latitude).toBe(32.075);
      expect(cell.longitude).toBe(34.780);
      expect(cell.network).toBe('Cellcom');
      expect(cell.technology).toBe('4G');
      expect(cell.frequency_mhz).toBe(1800);
      expect(cell.antenna_height_m).toBe(45);
      expect(cell.sectors).toHaveLength(3);
      expect(cell.sectors[0].azimuth_deg).toBe(0);
      expect(cell.sectors[1].azimuth_deg).toBe(120);
      expect(cell.sectors[2].azimuth_deg).toBe(240);
    });

    it('parses multiple rows', () => {
      const csv =
        HEADER +
        '\n' +
        makeRow({ cell_id: 'CELL-A' }) +
        '\n' +
        makeRow({ cell_id: 'CELL-B' });
      const result = parseCSV(csv);
      expect(result.errors).toHaveLength(0);
      expect(result.cells).toHaveLength(2);
      expect(result.cells[0].cell_id).toBe('CELL-A');
      expect(result.cells[1].cell_id).toBe('CELL-B');
    });

    it('handles empty CSV', () => {
      const result = parseCSV('');
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('Empty');
    });

    it('reports missing required columns', () => {
      const csv = 'cell_id,name\nCELL-1,Test';
      const result = parseCSV(csv);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some((e) => e.field === 'latitude')).toBe(true);
    });

    it('reports missing required values', () => {
      const row = makeRow({ cell_id: '' });
      const csv = HEADER + '\n' + row;
      const result = parseCSV(csv);
      expect(result.errors.some((e) => e.field === 'cell_id')).toBe(true);
    });

    it('reports invalid numbers', () => {
      const row = makeRow({ latitude: 'abc' });
      const csv = HEADER + '\n' + row;
      const result = parseCSV(csv);
      expect(result.errors.some((e) => e.field === 'latitude')).toBe(true);
    });

    it('handles unknown network as Other with warning', () => {
      const csv = HEADER + '\n' + makeRow({ network: 'Vodafone' });
      const result = parseCSV(csv);
      expect(result.cells).toHaveLength(1);
      expect(result.cells[0].network).toBe('Other');
      expect(result.warnings.some((w) => w.includes('Vodafone'))).toBe(true);
    });

    it('rejects invalid technology', () => {
      const csv = HEADER + '\n' + makeRow({ technology: 'LTE-A' });
      const result = parseCSV(csv);
      expect(result.errors.some((e) => e.field === 'technology')).toBe(true);
    });

    it('creates default omni sector when no sectors defined', () => {
      const row = makeRow({
        sector1_id: '',
        sector1_azimuth: '',
        sector2_id: '',
        sector2_azimuth: '',
        sector3_id: '',
        sector3_azimuth: '',
      });
      const csv = HEADER + '\n' + row;
      const result = parseCSV(csv);
      expect(result.cells).toHaveLength(1);
      expect(result.cells[0].sectors).toHaveLength(1);
      expect(result.cells[0].sectors[0].beamwidth_deg).toBe(360);
      expect(result.warnings.some((w) => w.includes('omni'))).toBe(true);
    });

    it('handles partial sectors (only 1 defined)', () => {
      const row = makeRow({
        sector2_id: '',
        sector2_azimuth: '',
        sector3_id: '',
        sector3_azimuth: '',
      });
      const csv = HEADER + '\n' + row;
      const result = parseCSV(csv);
      expect(result.cells).toHaveLength(1);
      expect(result.cells[0].sectors).toHaveLength(1);
      expect(result.cells[0].sectors[0].azimuth_deg).toBe(0);
    });

    it('handles quoted fields with commas', () => {
      const row = makeRow({ name: '"Cell A, Main Site"' });
      const csv = HEADER + '\n' + row;
      const result = parseCSV(csv);
      expect(result.cells).toHaveLength(1);
      expect(result.cells[0].name).toBe('Cell A, Main Site');
    });

    it('handles Windows line endings (CRLF)', () => {
      const csv = HEADER + '\r\n' + makeRow();
      const result = parseCSV(csv);
      expect(result.errors).toHaveLength(0);
      expect(result.cells).toHaveLength(1);
    });

    it('skips blank lines', () => {
      const csv = HEADER + '\n\n' + makeRow() + '\n\n';
      const result = parseCSV(csv);
      expect(result.cells).toHaveLength(1);
    });

    it('case-insensitive header matching', () => {
      const upperHeader = HEADER.toUpperCase();
      const csv = upperHeader + '\n' + makeRow();
      const result = parseCSV(csv);
      expect(result.errors).toHaveLength(0);
      expect(result.cells).toHaveLength(1);
    });

    it('rejects latitude out of range', () => {
      const csv = HEADER + '\n' + makeRow({ latitude: '100' });
      const result = parseCSV(csv);
      expect(result.errors.some((e) => e.field === 'latitude')).toBe(true);
    });

    it('rejects longitude out of range', () => {
      const csv = HEADER + '\n' + makeRow({ longitude: '200' });
      const result = parseCSV(csv);
      expect(result.errors.some((e) => e.field === 'longitude')).toBe(true);
    });
  });

  describe('generateCSVTemplate', () => {
    it('generates a valid header line', () => {
      const template = generateCSVTemplate();
      expect(template).toContain('cell_id');
      expect(template).toContain('sector3_vbeamwidth');
      expect(template.split(',').length).toBe(26);
    });
  });
});
