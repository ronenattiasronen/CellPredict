import type { Cell, SystemProfile, Technology, NetworkOperator } from '../models/types.js';

// ============================================================
// Sample Cell Data — Tel Aviv Area
// ============================================================
// Realistic but fictional cell data for testing and demonstration.
// Locations are in the greater Tel Aviv metropolitan area.

function makeSectors(
  cellId: string,
  azimuths: number[] = [0, 120, 240],
  beamwidth = 65,
  verticalBeamwidth = 7,
): Cell['sectors'] {
  return azimuths.map((az, i) => ({
    sector_id: `${cellId}-S${i + 1}`,
    azimuth_deg: az,
    beamwidth_deg: beamwidth,
    vertical_beamwidth_deg: verticalBeamwidth,
  }));
}

export const SAMPLE_CELLS: Cell[] = [
  // --- 2G (GSM 900) cells ---
  {
    cell_id: 'TLV-001',
    name: 'Azrieli Center',
    latitude: 32.0741,
    longitude: 34.7922,
    network: 'Cellcom',
    technology: '2G',
    frequency_mhz: 900,
    antenna_height_m: 50,
    tx_power_dbm: 43,
    antenna_gain_dbi: 18,
    mechanical_tilt: 2,
    electrical_tilt: 4,
    sectors: makeSectors('TLV-001'),
    qhyst_db: 4,
    qrxlevmin_dbm: -115,
  },
  {
    cell_id: 'TLV-002',
    name: 'Dizengoff Center',
    latitude: 32.0775,
    longitude: 34.7747,
    network: 'Partner',
    technology: '2G',
    frequency_mhz: 900,
    antenna_height_m: 40,
    tx_power_dbm: 43,
    antenna_gain_dbi: 17,
    mechanical_tilt: 3,
    electrical_tilt: 5,
    sectors: makeSectors('TLV-002', [30, 150, 270]),
    qhyst_db: 4,
    qrxlevmin_dbm: -115,
  },
  {
    cell_id: 'TLV-003',
    name: 'Rabin Square',
    latitude: 32.0809,
    longitude: 34.7806,
    network: 'Pelephone',
    technology: '2G',
    frequency_mhz: 900,
    antenna_height_m: 35,
    tx_power_dbm: 40,
    antenna_gain_dbi: 16,
    mechanical_tilt: 2,
    electrical_tilt: 3,
    sectors: makeSectors('TLV-003', [10, 130, 250]),
    qhyst_db: 4,
    qrxlevmin_dbm: -115,
  },
  // --- 3G (UMTS 2100) cells ---
  {
    cell_id: 'TLV-004',
    name: 'Sarona Market',
    latitude: 32.0720,
    longitude: 34.7868,
    network: 'Cellcom',
    technology: '3G',
    frequency_mhz: 2100,
    antenna_height_m: 45,
    tx_power_dbm: 43,
    antenna_gain_dbi: 18,
    mechanical_tilt: 3,
    electrical_tilt: 6,
    sectors: makeSectors('TLV-004'),
    qhyst_db: 4,
    qrxlevmin_dbm: -115,
  },
  {
    cell_id: 'TLV-005',
    name: 'Rothschild Blvd',
    latitude: 32.0637,
    longitude: 34.7750,
    network: 'Partner',
    technology: '3G',
    frequency_mhz: 2100,
    antenna_height_m: 38,
    tx_power_dbm: 41,
    antenna_gain_dbi: 17,
    mechanical_tilt: 2,
    electrical_tilt: 4,
    sectors: makeSectors('TLV-005', [45, 165, 285]),
    qhyst_db: 6,
    qrxlevmin_dbm: -115,
  },
  // --- 4G (LTE 1800) cells ---
  {
    cell_id: 'TLV-006',
    name: 'HaShalom Train Station',
    latitude: 32.0735,
    longitude: 34.7920,
    network: 'Cellcom',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 48,
    tx_power_dbm: 46,
    antenna_gain_dbi: 18,
    mechanical_tilt: 3,
    electrical_tilt: 5,
    sectors: makeSectors('TLV-006'),
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
  },
  {
    cell_id: 'TLV-007',
    name: 'Habima Theater',
    latitude: 32.0726,
    longitude: 34.7795,
    network: 'Partner',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 42,
    tx_power_dbm: 44,
    antenna_gain_dbi: 18,
    mechanical_tilt: 2,
    electrical_tilt: 4,
    sectors: makeSectors('TLV-007', [20, 140, 260]),
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
  },
  {
    cell_id: 'TLV-008',
    name: 'Carmel Market',
    latitude: 32.0657,
    longitude: 34.7672,
    network: 'Pelephone',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 36,
    tx_power_dbm: 43,
    antenna_gain_dbi: 17,
    mechanical_tilt: 3,
    electrical_tilt: 5,
    sectors: makeSectors('TLV-008', [60, 180, 300]),
    qhyst_db: 6,
    qrxlevmin_dbm: -120,
  },
  {
    cell_id: 'TLV-009',
    name: 'Tel Aviv University',
    latitude: 32.1133,
    longitude: 34.8044,
    network: 'Cellcom',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 55,
    tx_power_dbm: 46,
    antenna_gain_dbi: 18,
    mechanical_tilt: 2,
    electrical_tilt: 3,
    sectors: makeSectors('TLV-009'),
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
  },
  {
    cell_id: 'TLV-010',
    name: 'Jaffa Port',
    latitude: 32.0534,
    longitude: 34.7519,
    network: 'Partner',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 30,
    tx_power_dbm: 43,
    antenna_gain_dbi: 17,
    mechanical_tilt: 4,
    electrical_tilt: 6,
    sectors: makeSectors('TLV-010', [0, 120, 240]),
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
  },
];

// ============================================================
// Sample System Profiles
// ============================================================

export const SAMPLE_SYSTEMS: SystemProfile[] = [
  {
    system_id: 'SYS-PORTABLE-01',
    name: 'Portable Unit (2G)',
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
  },
  {
    system_id: 'SYS-VEHICLE-01',
    name: 'Vehicle-Mounted Unit (4G)',
    tx_power_dbm: 40,
    antenna_gain_dbi: 10,
    antenna_height_m: 3,
    frequency_mhz: 1800,
    technology: '4G',
    beamwidth_deg: 360,
    azimuth_deg: null,
    qhyst_db: 8,
    sensitivity_dbm: -110,
    additional_losses_db: 2,
  },
];

// ============================================================
// Procedural Sample Cell Generator
// ============================================================
// Generates realistic cell site data across the sample regions in REGIONS
// (currently Tel Aviv only). Adding a region needs no other code change.

export type SampleSize = 'small' | 'medium' | 'large';

interface TechConfig {
  technology: Technology;
  frequency_mhz: number;
  countSmall: number;
  countMedium: number;
  countLarge: number;
  heightRange: [number, number];
  powerRange: [number, number];
  gainRange: [number, number];
  qhyst_db: number;
  qrxlevmin_dbm: number;
  prefix: string;
}

const TECH_CONFIGS: TechConfig[] = [
  {
    technology: '2G', frequency_mhz: 900,
    countSmall: 3, countMedium: 25, countLarge: 100,
    heightRange: [30, 55], powerRange: [40, 43], gainRange: [16, 18],
    qhyst_db: 0, qrxlevmin_dbm: -115, prefix: 'G2',
  },
  {
    technology: '3G', frequency_mhz: 2100,
    countSmall: 2, countMedium: 25, countLarge: 100,
    heightRange: [30, 50], powerRange: [41, 43], gainRange: [16, 18],
    qhyst_db: 4, qrxlevmin_dbm: -115, prefix: 'G3',
  },
  {
    technology: '4G', frequency_mhz: 1800,
    countSmall: 5, countMedium: 35, countLarge: 150,
    heightRange: [25, 50], powerRange: [43, 46], gainRange: [17, 18],
    qhyst_db: 4, qrxlevmin_dbm: -120, prefix: 'G4',
  },
  {
    technology: '5G', frequency_mhz: 3500,
    countSmall: 0, countMedium: 15, countLarge: 50,
    heightRange: [15, 35], powerRange: [43, 46], gainRange: [17, 18],
    qhyst_db: 4, qrxlevmin_dbm: -120, prefix: 'G5',
  },
];

const OPERATORS: NetworkOperator[] = ['Cellcom', 'Partner', 'Pelephone'];

// Common azimuth patterns for 3-sector cells
const AZIMUTH_PATTERNS: number[][] = [
  [0, 120, 240],
  [10, 130, 250],
  [20, 140, 260],
  [30, 150, 270],
  [45, 165, 285],
  [60, 180, 300],
  [15, 135, 255],
  [40, 160, 280],
];

// ---- Region definitions for multi-region sample generation ----

interface RegionConfig {
  id: string;
  label: string;
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
  areaNames: readonly string[];
  /**
   * Optional west (sea) boundary as [lat, lng] points sorted by latitude.
   * Generated cells must lie east of it, so none land in the sea.
   */
  coastline?: readonly (readonly [number, number])[];
}

/** Keep generated cells at least ~150 m inland of the coastline. */
const COAST_BUFFER_DEG = 0.0015;

/**
 * Tel Aviv shoreline longitude by latitude, read from OpenStreetMap tiles.
 * The region's bounding box extends into the Mediterranean, so cells are
 * redrawn until they fall east of this line.
 */
const TLV_COASTLINE: readonly (readonly [number, number])[] = [
  [32.035, 34.7434], [32.045, 34.7444], [32.055, 34.7512], [32.065, 34.7606],
  [32.075, 34.7642], [32.085, 34.7674], [32.095, 34.7720], [32.105, 34.7756],
  [32.115, 34.7800], [32.125, 34.7842],
];

/** Linear interpolation of the coastline longitude at a latitude (clamped at the ends). */
function coastLngAt(coastline: readonly (readonly [number, number])[], lat: number): number {
  const first = coastline[0];
  const last = coastline[coastline.length - 1];
  if (lat <= first[0]) return first[1];
  if (lat >= last[0]) return last[1];
  for (let i = 0; i < coastline.length - 1; i++) {
    const [la0, ln0] = coastline[i];
    const [la1, ln1] = coastline[i + 1];
    if (lat >= la0 && lat <= la1) return ln0 + ((lat - la0) / (la1 - la0)) * (ln1 - ln0);
  }
  return last[1];
}

const TLV_AREA_NAMES = [
  'Allenby', 'Ben Yehuda', 'Dizengoff', 'HaYarkon', 'King George',
  'Rothschild', 'Nahalat Binyamin', 'Florentin', 'Neve Tzedek', 'Kerem HaTeimanim',
  'Sarona', 'Basel', 'Nordau', 'Ibn Gvirol', 'Arlozorov',
  'Kaplan', 'Lincoln', 'Bograshov', 'Gordon', 'Frishman',
  'HaShalom', 'Rabin', 'Habima', 'Carmel', 'Jaffa Port',
  'HaKovshim', 'Neve Sha\'anan', 'HaTikva', 'Montefiore', 'Sheinkin',
  'Yehuda HaLevi', 'Herzl', 'Levinsky', 'Salame', 'Eilat',
  'Yefet', 'HaAliya', 'Kaufman', 'HaMasger', 'HaArba\'a',
  'Pinkas', 'Weizmann', 'Jabotinsky', 'Begin', 'Namir',
  'Yigal Alon', 'Derech HaShalom', 'La Guardia', 'Ben Gurion', 'Trumpeldor',
] as const;

export const REGIONS: readonly RegionConfig[] = [
  { id: 'TLV', label: 'Tel Aviv', latMin: 32.040, latMax: 32.120, lngMin: 34.750, lngMax: 34.820, areaNames: TLV_AREA_NAMES, coastline: TLV_COASTLINE },
] as const;

/**
 * Seeded pseudo-random number generator for deterministic sample data.
 * Uses mulberry32 algorithm.
 */
function createRng(seed: number) {
  let state = seed;
  return (): number => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.round(randRange(rng, min, max));
}

function randPick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Generate sample cells of the requested size.
 * Uses a seeded RNG so results are deterministic.
 * Medium/large sizes distribute cells round-robin across REGIONS.
 */
export function generateSampleCells(size: SampleSize): Cell[] {
  if (size === 'small') return SAMPLE_CELLS;

  const rng = createRng(42); // deterministic seed
  const cells: Cell[] = [];

  for (const cfg of TECH_CONFIGS) {
    const count = size === 'medium' ? cfg.countMedium : cfg.countLarge;
    // Track per-region counters for unique cell IDs
    const regionCounters: Record<string, number> = {};
    for (const r of REGIONS) regionCounters[r.id] = 0;

    for (let i = 0; i < count; i++) {
      // Round-robin region assignment for even distribution
      const region = REGIONS[i % REGIONS.length];
      regionCounters[region.id]++;
      const regionIdx = regionCounters[region.id];

      const cellId = `${region.id}-${cfg.prefix}-${String(regionIdx).padStart(3, '0')}`;
      const areaName = randPick(rng, region.areaNames);
      const perRegionCount = Math.ceil(count / REGIONS.length);
      const suffix = perRegionCount > region.areaNames.length ? ` #${regionIdx}` : '';

      let lat = randRange(rng, region.latMin, region.latMax);
      let lng = randRange(rng, region.lngMin, region.lngMax);
      // Redraw points that fall in the sea (bounded: the box is mostly land)
      const coast = region.coastline;
      for (let tries = 0; coast && tries < 50 && lng <= coastLngAt(coast, lat) + COAST_BUFFER_DEG; tries++) {
        lat = randRange(rng, region.latMin, region.latMax);
        lng = randRange(rng, region.lngMin, region.lngMax);
      }
      const height = randInt(rng, cfg.heightRange[0], cfg.heightRange[1]);
      const power = randInt(rng, cfg.powerRange[0], cfg.powerRange[1]);
      const gain = randInt(rng, cfg.gainRange[0], cfg.gainRange[1]);
      const mechTilt = randInt(rng, 1, 5);
      const elecTilt = randInt(rng, 2, 8);
      const operator = randPick(rng, OPERATORS);
      const azimuths = randPick(rng, AZIMUTH_PATTERNS);

      cells.push({
        cell_id: cellId,
        name: `${areaName}${suffix}`,
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        network: operator,
        technology: cfg.technology,
        frequency_mhz: cfg.frequency_mhz,
        antenna_height_m: height,
        tx_power_dbm: power,
        antenna_gain_dbi: gain,
        mechanical_tilt: mechTilt,
        electrical_tilt: elecTilt,
        sectors: makeSectors(cellId, azimuths),
        qhyst_db: cfg.qhyst_db,
        qrxlevmin_dbm: cfg.qrxlevmin_dbm,
      });
    }
  }

  return cells;
}
