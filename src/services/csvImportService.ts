import type { Cell, Sector, Technology, NetworkOperator } from '../models/types.js';

export interface CSVParseResult {
  cells: Cell[];
  errors: CSVParseError[];
  warnings: string[];
}

export interface CSVParseError {
  row: number;
  field: string;
  message: string;
  value?: string;
}

// --- CSV Column Definitions ---
// Expected header row:
// cell_id,name,latitude,longitude,network,technology,frequency_mhz,
// antenna_height_m,tx_power_dbm,antenna_gain_dbi,mechanical_tilt,electrical_tilt,
// qhyst_db,qrxlevmin_dbm,
// sector1_id,sector1_azimuth,sector1_beamwidth,sector1_vbeamwidth,
// sector2_id,sector2_azimuth,sector2_beamwidth,sector2_vbeamwidth,
// sector3_id,sector3_azimuth,sector3_beamwidth,sector3_vbeamwidth

const REQUIRED_FIELDS = [
  'cell_id',
  'name',
  'latitude',
  'longitude',
  'network',
  'technology',
  'frequency_mhz',
  'antenna_height_m',
  'tx_power_dbm',
  'antenna_gain_dbi',
  'mechanical_tilt',
  'electrical_tilt',
  'qhyst_db',
  'qrxlevmin_dbm',
] as const;

const VALID_TECHNOLOGIES: Technology[] = ['2G', '3G', '4G', '5G'];

/**
 * Parse CSV text into Cell objects.
 * Supports up to 3 sectors per cell via sector1_*, sector2_*, sector3_* columns.
 */
export function parseCSV(csvText: string): CSVParseResult {
  const errors: CSVParseError[] = [];
  const warnings: string[] = [];
  const cells: Cell[] = [];

  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    errors.push({ row: 0, field: '', message: 'Empty CSV file' });
    return { cells, errors, warnings };
  }

  // Parse header
  const headers = parseCSVLine(lines[0]).map((h) =>
    h.trim().toLowerCase().replace(/\s+/g, '_'),
  );

  // Validate required fields exist
  for (const field of REQUIRED_FIELDS) {
    if (!headers.includes(field)) {
      errors.push({
        row: 0,
        field,
        message: `Missing required column: ${field}`,
      });
    }
  }

  if (errors.length > 0) {
    return { cells, errors, warnings };
  }

  // Parse data rows
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;

    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = values[j]?.trim() ?? '';
    }

    const cell = parseRow(row, i + 1, errors, warnings);
    if (cell) {
      cells.push(cell);
    }
  }

  if (cells.length === 0 && errors.length === 0) {
    warnings.push('No valid data rows found in CSV');
  }

  return { cells, errors, warnings };
}

function parseRow(
  row: Record<string, string>,
  rowNum: number,
  errors: CSVParseError[],
  warnings: string[],
): Cell | null {
  let hasError = false;

  function requireString(field: string): string {
    const val = row[field];
    if (!val || val.length === 0) {
      errors.push({
        row: rowNum,
        field,
        message: `Missing required value`,
        value: val,
      });
      hasError = true;
      return '';
    }
    return val;
  }

  function requireNumber(field: string): number {
    const val = row[field];
    const num = Number(val);
    if (val === '' || val === undefined || isNaN(num)) {
      errors.push({
        row: rowNum,
        field,
        message: `Invalid number`,
        value: val,
      });
      hasError = true;
      return 0;
    }
    return num;
  }

  function optionalNumber(field: string): number | undefined {
    const val = row[field];
    if (val === '' || val === undefined) return undefined;
    const num = Number(val);
    if (isNaN(num)) return undefined;
    return num;
  }

  const cell_id = requireString('cell_id');
  const name = requireString('name');
  const latitude = requireNumber('latitude');
  const longitude = requireNumber('longitude');
  const networkRaw = requireString('network');
  const technologyRaw = requireString('technology');
  const frequency_mhz = requireNumber('frequency_mhz');
  const antenna_height_m = requireNumber('antenna_height_m');
  const tx_power_dbm = requireNumber('tx_power_dbm');
  const antenna_gain_dbi = requireNumber('antenna_gain_dbi');
  const mechanical_tilt = requireNumber('mechanical_tilt');
  const electrical_tilt = requireNumber('electrical_tilt');
  const qhyst_db = requireNumber('qhyst_db');
  const qrxlevmin_dbm = requireNumber('qrxlevmin_dbm');

  // Validate technology
  const technology = technologyRaw.toUpperCase() as Technology;
  if (!VALID_TECHNOLOGIES.includes(technology)) {
    errors.push({
      row: rowNum,
      field: 'technology',
      message: `Invalid technology. Must be one of: ${VALID_TECHNOLOGIES.join(', ')}`,
      value: technologyRaw,
    });
    hasError = true;
  }

  // Validate network (case-insensitive match)
  let network: NetworkOperator = 'Other';
  const networkLower = networkRaw.toLowerCase();
  if (networkLower === 'cellcom') network = 'Cellcom';
  else if (networkLower === 'partner') network = 'Partner';
  else if (networkLower === 'pelephone') network = 'Pelephone';
  else if (networkLower === 'other') network = 'Other';
  else {
    warnings.push(
      `Row ${rowNum}: Unknown network "${networkRaw}", defaulting to "Other"`,
    );
    network = 'Other';
  }

  // Validate coordinate ranges
  if (latitude !== 0 && (latitude < -90 || latitude > 90)) {
    errors.push({
      row: rowNum,
      field: 'latitude',
      message: 'Latitude must be between -90 and 90',
      value: String(latitude),
    });
    hasError = true;
  }
  if (longitude !== 0 && (longitude < -180 || longitude > 180)) {
    errors.push({
      row: rowNum,
      field: 'longitude',
      message: 'Longitude must be between -180 and 180',
      value: String(longitude),
    });
    hasError = true;
  }

  if (hasError) return null;

  // Parse sectors
  const sectors: Sector[] = [];
  for (let s = 1; s <= 3; s++) {
    const sectorId = row[`sector${s}_id`];
    const azimuth = optionalNumber(`sector${s}_azimuth`);
    const beamwidth = optionalNumber(`sector${s}_beamwidth`);
    const vbeamwidth = optionalNumber(`sector${s}_vbeamwidth`);

    if (sectorId && azimuth !== undefined) {
      sectors.push({
        sector_id: sectorId,
        azimuth_deg: azimuth,
        beamwidth_deg: beamwidth ?? 65,
        vertical_beamwidth_deg: vbeamwidth ?? 7,
      });
    }
  }

  // If no sectors defined, create a default omni sector
  if (sectors.length === 0) {
    warnings.push(
      `Row ${rowNum}: No sectors defined for cell "${cell_id}", creating default omni sector`,
    );
    sectors.push({
      sector_id: `${cell_id}-S1`,
      azimuth_deg: 0,
      beamwidth_deg: 360,
      vertical_beamwidth_deg: 7,
    });
  }

  // Parse optional elevation
  const elevation_m = optionalNumber('elevation_m');

  return {
    cell_id,
    name,
    latitude,
    longitude,
    network,
    technology,
    frequency_mhz,
    antenna_height_m,
    ...(elevation_m !== undefined ? { elevation_m } : {}),
    tx_power_dbm,
    antenna_gain_dbi,
    mechanical_tilt,
    electrical_tilt,
    sectors,
    qhyst_db,
    qrxlevmin_dbm,
  };
}

/**
 * Parse a single CSV line, handling quoted fields with commas.
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        // Check for escaped quote ""
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++; // skip next quote
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
  }
  result.push(current);
  return result;
}

/**
 * Generate a CSV template string with the expected header row.
 */
export function generateCSVTemplate(): string {
  const headers = [
    'cell_id',
    'name',
    'latitude',
    'longitude',
    'network',
    'technology',
    'frequency_mhz',
    'antenna_height_m',
    'elevation_m',
    'tx_power_dbm',
    'antenna_gain_dbi',
    'mechanical_tilt',
    'electrical_tilt',
    'qhyst_db',
    'qrxlevmin_dbm',
    'sector1_id',
    'sector1_azimuth',
    'sector1_beamwidth',
    'sector1_vbeamwidth',
    'sector2_id',
    'sector2_azimuth',
    'sector2_beamwidth',
    'sector2_vbeamwidth',
    'sector3_id',
    'sector3_azimuth',
    'sector3_beamwidth',
    'sector3_vbeamwidth',
  ];
  return headers.join(',');
}
