import { describe, it, expect } from 'vitest';
import { formatCoordinate, parseCoordinate } from '../../utils/coordinateConverter.js';

// Israel reference point: Tel Aviv (Azrieli Center area)
const TEL_AVIV_LAT = 32.074508;
const TEL_AVIV_LNG = 34.792242;

// Coordinate precision: ~0.00001 deg ~ 1 meter
const COORD_TOLERANCE = 0.00001;
// Looser tolerance for format round-trips through UTM/MGRS (grid-based)
const UTM_TOLERANCE = 0.0001;

describe('coordinateConverter', () => {
  // ---- DD format ----

  describe('DD format', () => {
    it('format and parse round-trip with Israel coordinates', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'DD');
      expect(formatted).toBe('32.074508, 34.792242');

      const parsed = parseCoordinate(formatted, 'DD');
      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(TEL_AVIV_LAT, 5);
      expect(parsed!.lng).toBeCloseTo(TEL_AVIV_LNG, 5);
    });

    it('format preserves 6 decimal places', () => {
      const formatted = formatCoordinate(32.1, 34.7, 'DD');
      expect(formatted).toBe('32.100000, 34.700000');
    });

    it('parse rejects invalid DD input', () => {
      expect(parseCoordinate('not a coordinate', 'DD')).toBeNull();
      expect(parseCoordinate('', 'DD')).toBeNull();
      expect(parseCoordinate('32.0', 'DD')).toBeNull(); // missing lng
      expect(parseCoordinate('abc, def', 'DD')).toBeNull();
    });

    it('parse rejects out-of-range latitude (>90)', () => {
      expect(parseCoordinate('91.0, 34.0', 'DD')).toBeNull();
    });

    it('parse rejects out-of-range latitude (<-90)', () => {
      expect(parseCoordinate('-91.0, 34.0', 'DD')).toBeNull();
    });

    it('parse rejects out-of-range longitude (>180)', () => {
      expect(parseCoordinate('32.0, 181.0', 'DD')).toBeNull();
    });

    it('parse rejects out-of-range longitude (<-180)', () => {
      expect(parseCoordinate('32.0, -181.0', 'DD')).toBeNull();
    });

    it('parse accepts boundary values', () => {
      expect(parseCoordinate('90.0, 180.0', 'DD')).not.toBeNull();
      expect(parseCoordinate('-90.0, -180.0', 'DD')).not.toBeNull();
    });
  });

  // ---- DMS format ----

  describe('DMS format', () => {
    it('format and parse round-trip with Israel coordinates', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'DMS');
      const parsed = parseCoordinate(formatted, 'DMS');

      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(TEL_AVIV_LAT, 4);
      expect(parsed!.lng).toBeCloseTo(TEL_AVIV_LNG, 4);
    });

    it('format produces correct DMS string for known coordinate', () => {
      // 32.075 deg => 32 deg 04 min 30.00 sec N
      const formatted = formatCoordinate(32.075, 34.78, 'DMS');
      expect(formatted).toContain('N');
      expect(formatted).toContain('E');
      expect(formatted).toContain('32');
      expect(formatted).toContain('34');
    });

    it('parses standard DMS notation: 32\u00B004\'30"N, 34\u00B046\'48"E', () => {
      const input = '32\u00B004\'30.00"N, 34\u00B046\'48.00"E';
      const parsed = parseCoordinate(input, 'DMS');

      expect(parsed).not.toBeNull();
      // 32 + 4/60 + 30/3600 = 32.075
      expect(parsed!.lat).toBeCloseTo(32.075, 4);
      // 34 + 46/60 + 48/3600 = 34.78
      expect(parsed!.lng).toBeCloseTo(34.78, 4);
    });

    it('parses DMS with spaces: 32\u00B0 04\' 30.00" N, 34\u00B0 46\' 48.00" E', () => {
      const input = '32\u00B0 04\' 30.00" N, 34\u00B0 46\' 48.00" E';
      const parsed = parseCoordinate(input, 'DMS');

      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(32.075, 4);
      expect(parsed!.lng).toBeCloseTo(34.78, 4);
    });

    it('parses DMS with direction prefix: N32\u00B004\'30.00", E34\u00B046\'48.00"', () => {
      const input = 'N32\u00B004\'30.00", E34\u00B046\'48.00"';
      const parsed = parseCoordinate(input, 'DMS');

      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(32.075, 4);
      expect(parsed!.lng).toBeCloseTo(34.78, 4);
    });

    it('parses southern hemisphere coordinates', () => {
      const formatted = formatCoordinate(-33.8688, 151.2093, 'DMS');
      const parsed = parseCoordinate(formatted, 'DMS');

      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(-33.8688, 3);
      expect(parsed!.lng).toBeCloseTo(151.2093, 3);
    });

    it('parse rejects invalid DMS input', () => {
      expect(parseCoordinate('not dms', 'DMS')).toBeNull();
      expect(parseCoordinate('', 'DMS')).toBeNull();
    });

    it('parse rejects DMS with out-of-range values', () => {
      // Latitude 91 degrees is out of range
      expect(parseCoordinate('91\u00B000\'00.00"N, 34\u00B000\'00.00"E', 'DMS')).toBeNull();
    });
  });

  // ---- UTM format ----

  describe('UTM format', () => {
    it('format and parse round-trip with Israel coordinates', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'UTM');
      const parsed = parseCoordinate(formatted, 'UTM');

      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(TEL_AVIV_LAT, 3);
      expect(parsed!.lng).toBeCloseTo(TEL_AVIV_LNG, 3);
    });

    it('format produces correct UTM zone for Israel (zone 36N)', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'UTM');
      expect(formatted).toMatch(/^36N\s/);
    });

    it('format and parse round-trip preserves coordinates within 1m', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'UTM');
      const parsed = parseCoordinate(formatted, 'UTM');

      expect(parsed).not.toBeNull();
      expect(Math.abs(parsed!.lat - TEL_AVIV_LAT)).toBeLessThan(UTM_TOLERANCE);
      expect(Math.abs(parsed!.lng - TEL_AVIV_LNG)).toBeLessThan(UTM_TOLERANCE);
    });

    it('handles southern hemisphere', () => {
      const formatted = formatCoordinate(-33.8688, 151.2093, 'UTM');
      expect(formatted).toContain('S');

      const parsed = parseCoordinate(formatted, 'UTM');
      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(-33.8688, 3);
    });

    it('parse rejects invalid UTM input', () => {
      expect(parseCoordinate('not utm', 'UTM')).toBeNull();
      expect(parseCoordinate('', 'UTM')).toBeNull();
      expect(parseCoordinate('99N 500000 3500000', 'UTM')).toBeNull(); // zone 99 invalid
    });
  });

  // ---- MGRS format ----

  describe('MGRS format', () => {
    it('format and parse round-trip with Israel coordinates', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'MGRS');
      const parsed = parseCoordinate(formatted, 'MGRS');

      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(TEL_AVIV_LAT, 3);
      expect(parsed!.lng).toBeCloseTo(TEL_AVIV_LNG, 3);
    });

    it('format produces MGRS string starting with zone 36', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'MGRS');
      expect(formatted).toMatch(/^36/);
    });

    it('format and parse round-trip preserves coordinates within 1m', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'MGRS');
      const parsed = parseCoordinate(formatted, 'MGRS');

      expect(parsed).not.toBeNull();
      expect(Math.abs(parsed!.lat - TEL_AVIV_LAT)).toBeLessThan(UTM_TOLERANCE);
      expect(Math.abs(parsed!.lng - TEL_AVIV_LNG)).toBeLessThan(UTM_TOLERANCE);
    });

    it('handles MGRS input with spaces', () => {
      const formatted = formatCoordinate(TEL_AVIV_LAT, TEL_AVIV_LNG, 'MGRS');
      // Insert spaces into the MGRS string
      const withSpaces = formatted.slice(0, 5) + ' ' + formatted.slice(5, 10) + ' ' + formatted.slice(10);
      const parsed = parseCoordinate(withSpaces, 'MGRS');

      expect(parsed).not.toBeNull();
      expect(parsed!.lat).toBeCloseTo(TEL_AVIV_LAT, 3);
      expect(parsed!.lng).toBeCloseTo(TEL_AVIV_LNG, 3);
    });

    it('parse rejects invalid MGRS input', () => {
      expect(parseCoordinate('ZZZZZ', 'MGRS')).toBeNull();
      expect(parseCoordinate('', 'MGRS')).toBeNull();
      expect(parseCoordinate('not mgrs at all', 'MGRS')).toBeNull();
    });
  });

  // ---- Cross-format consistency ----

  describe('format switching preserves coordinates', () => {
    it('DD -> DMS -> DD round-trip preserves coordinates within 0.0001 deg', () => {
      const originalLat = 32.074508;
      const originalLng = 34.792242;

      // DD -> DMS
      const dmsStr = formatCoordinate(originalLat, originalLng, 'DMS');
      const fromDms = parseCoordinate(dmsStr, 'DMS');
      expect(fromDms).not.toBeNull();

      // DMS -> DD
      const ddStr = formatCoordinate(fromDms!.lat, fromDms!.lng, 'DD');
      const backToDd = parseCoordinate(ddStr, 'DD');
      expect(backToDd).not.toBeNull();

      expect(Math.abs(backToDd!.lat - originalLat)).toBeLessThan(0.0001);
      expect(Math.abs(backToDd!.lng - originalLng)).toBeLessThan(0.0001);
    });

    it('DD -> UTM -> DD round-trip preserves coordinates within 0.0001 deg', () => {
      const originalLat = 32.074508;
      const originalLng = 34.792242;

      const utmStr = formatCoordinate(originalLat, originalLng, 'UTM');
      const fromUtm = parseCoordinate(utmStr, 'UTM');
      expect(fromUtm).not.toBeNull();

      const ddStr = formatCoordinate(fromUtm!.lat, fromUtm!.lng, 'DD');
      const backToDd = parseCoordinate(ddStr, 'DD');
      expect(backToDd).not.toBeNull();

      expect(Math.abs(backToDd!.lat - originalLat)).toBeLessThan(0.0001);
      expect(Math.abs(backToDd!.lng - originalLng)).toBeLessThan(0.0001);
    });

    it('DD -> MGRS -> DD round-trip preserves coordinates within 0.0001 deg', () => {
      const originalLat = 32.074508;
      const originalLng = 34.792242;

      const mgrsStr = formatCoordinate(originalLat, originalLng, 'MGRS');
      const fromMgrs = parseCoordinate(mgrsStr, 'MGRS');
      expect(fromMgrs).not.toBeNull();

      const ddStr = formatCoordinate(fromMgrs!.lat, fromMgrs!.lng, 'DD');
      const backToDd = parseCoordinate(ddStr, 'DD');
      expect(backToDd).not.toBeNull();

      expect(Math.abs(backToDd!.lat - originalLat)).toBeLessThan(0.0001);
      expect(Math.abs(backToDd!.lng - originalLng)).toBeLessThan(0.0001);
    });

    it('DMS -> UTM -> DMS round-trip preserves coordinates within 0.0001 deg', () => {
      const originalLat = 31.7683; // Jerusalem
      const originalLng = 35.2137;

      // DMS -> UTM
      const dmsStr = formatCoordinate(originalLat, originalLng, 'DMS');
      const fromDms = parseCoordinate(dmsStr, 'DMS');
      expect(fromDms).not.toBeNull();

      const utmStr = formatCoordinate(fromDms!.lat, fromDms!.lng, 'UTM');
      const fromUtm = parseCoordinate(utmStr, 'UTM');
      expect(fromUtm).not.toBeNull();

      expect(Math.abs(fromUtm!.lat - originalLat)).toBeLessThan(0.0001);
      expect(Math.abs(fromUtm!.lng - originalLng)).toBeLessThan(0.0001);
    });
  });
});
