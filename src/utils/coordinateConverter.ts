// ============================================================
// Coordinate Converter Utility
// Supports DD, DMS, UTM, and MGRS coordinate formats
// ============================================================

import proj4 from 'proj4';
import { forward as mgrsForward, toPoint as mgrsToPoint } from 'mgrs';

export type CoordFormat = 'DD' | 'DMS' | 'UTM' | 'MGRS';

/** Supported formats for UI dropdowns */
export const COORD_FORMATS: { value: CoordFormat; label: string }[] = [
  { value: 'DD', label: 'Decimal Degrees' },
  { value: 'DMS', label: 'Degrees Minutes Seconds' },
  { value: 'UTM', label: 'UTM' },
  { value: 'MGRS', label: 'MGRS' },
];

// ---- Helpers ----

/** Compute UTM zone number from longitude */
function utmZone(lng: number): number {
  return Math.floor((lng + 180) / 6) + 1;
}

/** Build a proj4 projection string for a given UTM zone and hemisphere */
function utmProj(zone: number, south: boolean): string {
  return (
    `+proj=utm +zone=${zone} +datum=WGS84 +units=m +no_defs` +
    (south ? ' +south' : '')
  );
}

const WGS84 = '+proj=longlat +datum=WGS84 +no_defs';

// ---- DD helpers ----

function formatDD(lat: number, lng: number): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

function parseDD(input: string): { lat: number; lng: number } | null {
  const parts = input.split(',').map((s) => s.trim());
  if (parts.length !== 2) return null;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

// ---- DMS helpers ----

function decimalToDMS(
  value: number,
  posDir: string,
  negDir: string,
): string {
  const dir = value >= 0 ? posDir : negDir;
  const abs = Math.abs(value);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = (minFloat - min) * 60;
  const degStr = String(deg).padStart(2, '0');
  const minStr = String(min).padStart(2, '0');
  const secStr = sec.toFixed(2).padStart(5, '0');
  return `${degStr}\u00B0${minStr}'${secStr}"${dir}`;
}

function formatDMS(lat: number, lng: number): string {
  return `${decimalToDMS(lat, 'N', 'S')}, ${decimalToDMS(lng, 'E', 'W')}`;
}

/**
 * Parse a single DMS component.
 * Handles formats like:
 *   32°04'30.00"N   32° 04' 30.00" N   N32°04'30.00"   32 04 30.00 N
 */
function parseSingleDMS(raw: string): number | null {
  const s = raw.trim();
  if (s.length === 0) return null;

  // Regex: optional leading direction, then degrees, minutes, seconds, optional trailing direction
  // Accepts ° or 'd' as degree separator, ' or m as minute, " or s as second
  const re =
    /^([NSEW])?\s*(-?\d+(?:\.\d+)?)[°d\s]\s*(\d+(?:\.\d+)?)['\u2019m\s]\s*(\d+(?:\.\d+)?)[""\u201Ds]?\s*([NSEW])?$/i;

  const match = re.exec(s);
  if (!match) return null;

  const dirFront = match[1]?.toUpperCase();
  const deg = Number(match[2]);
  const min = Number(match[3]);
  const sec = Number(match[4]);
  const dirBack = match[5]?.toUpperCase();

  // Exactly one direction indicator required
  const dir = dirFront ?? dirBack;
  if (!dir) return null;
  if (dirFront && dirBack) return null;

  if (!Number.isFinite(deg) || !Number.isFinite(min) || !Number.isFinite(sec))
    return null;
  if (min < 0 || min >= 60 || sec < 0 || sec >= 60) return null;

  const decimal = Math.abs(deg) + min / 60 + sec / 3600;
  const sign = dir === 'S' || dir === 'W' ? -1 : 1;
  return decimal * sign;
}

function parseDMS(input: string): { lat: number; lng: number } | null {
  // Split on comma
  const parts = input.split(',').map((p) => p.trim());
  if (parts.length !== 2) return null;

  const lat = parseSingleDMS(parts[0]);
  const lng = parseSingleDMS(parts[1]);
  if (lat === null || lng === null) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  return { lat, lng };
}

// ---- UTM helpers ----

function formatUTM(lat: number, lng: number): string {
  const zone = utmZone(lng);
  const hemisphere = lat >= 0 ? 'N' : 'S';
  const south = lat < 0;
  const converter = proj4(WGS84, utmProj(zone, south));
  const result = converter.forward([lng, lat]);
  const easting = Math.round(result[0]);
  const northing = Math.round(result[1]);
  return `${zone}${hemisphere} ${easting} ${northing}`;
}

function parseUTM(input: string): { lat: number; lng: number } | null {
  // Format: "36N 693456 3551234" or "36 N 693456 3551234"
  const re = /^\s*(\d{1,2})\s*([NnSs])\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/;
  const match = re.exec(input.trim());
  if (!match) return null;

  const zone = Number(match[1]);
  const hemisphere = match[2].toUpperCase();
  const easting = Number(match[3]);
  const northing = Number(match[4]);

  if (zone < 1 || zone > 60) return null;
  if (!Number.isFinite(easting) || !Number.isFinite(northing)) return null;

  const south = hemisphere === 'S';
  const converter = proj4(utmProj(zone, south), WGS84);
  const result = converter.forward([easting, northing]);
  const lng = result[0];
  const lat = result[1];

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

// ---- MGRS helpers ----

function formatMGRS(lat: number, lng: number): string {
  // mgrs.forward expects [lng, lat] and precision (5 = 1m)
  return mgrsForward([lng, lat], 5);
}

function parseMGRS(input: string): { lat: number; lng: number } | null {
  try {
    const cleaned = input.trim().toUpperCase().replace(/\s/g, '');
    if (cleaned.length === 0) return null;
    // toPoint returns [lng, lat]
    const point = mgrsToPoint(cleaned);
    const lng = point[0];
    const lat = point[1];
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}

// ---- Public API ----

/**
 * Format a lat/lng pair to a string in the specified coordinate format.
 */
export function formatCoordinate(
  lat: number,
  lng: number,
  format: CoordFormat,
): string {
  switch (format) {
    case 'DD':
      return formatDD(lat, lng);
    case 'DMS':
      return formatDMS(lat, lng);
    case 'UTM':
      return formatUTM(lat, lng);
    case 'MGRS':
      return formatMGRS(lat, lng);
  }
}

/**
 * Parse a coordinate string back to lat/lng.
 * Returns null if the input is invalid for the specified format.
 */
export function parseCoordinate(
  input: string,
  format: CoordFormat,
): { lat: number; lng: number } | null {
  switch (format) {
    case 'DD':
      return parseDD(input);
    case 'DMS':
      return parseDMS(input);
    case 'UTM':
      return parseUTM(input);
    case 'MGRS':
      return parseMGRS(input);
  }
}
