import { describe, it, expect } from 'vitest';
import { generateSampleCells, SAMPLE_CELLS, REGIONS } from '../../constants/sampleData.js';

describe('generateSampleCells', () => {
  it('returns original 10 cells for small size', () => {
    const cells = generateSampleCells('small');
    expect(cells).toBe(SAMPLE_CELLS);
    expect(cells.length).toBe(10);
  });

  it('generates ~100 cells for medium size', () => {
    const cells = generateSampleCells('medium');
    expect(cells.length).toBeGreaterThanOrEqual(80);
    expect(cells.length).toBeLessThanOrEqual(120);
  });

  it('generates ~400 cells for large size', () => {
    const cells = generateSampleCells('large');
    expect(cells.length).toBeGreaterThanOrEqual(350);
    expect(cells.length).toBeLessThanOrEqual(450);
  });

  it('includes all four technology generations in large sample', () => {
    const cells = generateSampleCells('large');
    const techs = new Set(cells.map((c) => c.technology));
    expect(techs.has('2G')).toBe(true);
    expect(techs.has('3G')).toBe(true);
    expect(techs.has('4G')).toBe(true);
    expect(techs.has('5G')).toBe(true);
  });

  it('includes all three operators', () => {
    const cells = generateSampleCells('large');
    const operators = new Set(cells.map((c) => c.network));
    expect(operators.has('Cellcom')).toBe(true);
    expect(operators.has('Partner')).toBe(true);
    expect(operators.has('Pelephone')).toBe(true);
  });

  it('produces deterministic results (seeded RNG)', () => {
    const a = generateSampleCells('large');
    const b = generateSampleCells('large');
    expect(a.length).toBe(b.length);
    expect(a[0].cell_id).toBe(b[0].cell_id);
    expect(a[0].latitude).toBe(b[0].latitude);
    expect(a[a.length - 1].cell_id).toBe(b[b.length - 1].cell_id);
  });

  it('has exactly one sample region: Tel Aviv', () => {
    expect(REGIONS.map((r) => r.id)).toEqual(['TLV']);
  });

  it('all cells have valid coordinates inside the Tel Aviv region', () => {
    const cells = generateSampleCells('large');
    const [tlv] = REGIONS;
    for (const cell of cells) {
      expect(cell.latitude).toBeGreaterThanOrEqual(tlv.latMin);
      expect(cell.latitude).toBeLessThanOrEqual(tlv.latMax);
      expect(cell.longitude).toBeGreaterThanOrEqual(tlv.lngMin);
      expect(cell.longitude).toBeLessThanOrEqual(tlv.lngMax);
    }
  });

  it('no sample cell is in the sea (all east of the Tel Aviv coastline)', () => {
    // Shoreline longitude by latitude, read from OpenStreetMap tiles (Dec 2026).
    // Kept here, independent of the generator's own constant, so the test checks it.
    const COAST: ReadonlyArray<[number, number]> = [
      [32.035, 34.7434], [32.045, 34.7444], [32.055, 34.7512], [32.065, 34.7606],
      [32.075, 34.7642], [32.085, 34.7674], [32.095, 34.772], [32.105, 34.7756],
      [32.115, 34.78], [32.125, 34.7842],
    ];
    const coastLngAt = (lat: number): number => {
      for (let i = 0; i < COAST.length - 1; i++) {
        const [la0, ln0] = COAST[i];
        const [la1, ln1] = COAST[i + 1];
        if (lat >= la0 && lat <= la1) return ln0 + ((lat - la0) / (la1 - la0)) * (ln1 - ln0);
      }
      return lat < COAST[0][0] ? COAST[0][1] : COAST[COAST.length - 1][1];
    };
    for (const size of ['small', 'medium', 'large'] as const) {
      for (const cell of generateSampleCells(size)) {
        expect(cell.longitude, `${cell.cell_id} at ${cell.latitude},${cell.longitude}`).toBeGreaterThan(
          coastLngAt(cell.latitude),
        );
      }
    }
  });

  it('all cells have 3 sectors', () => {
    const cells = generateSampleCells('medium');
    for (const cell of cells) {
      expect(cell.sectors.length).toBe(3);
      for (const sector of cell.sectors) {
        expect(sector.azimuth_deg).toBeGreaterThanOrEqual(0);
        expect(sector.azimuth_deg).toBeLessThanOrEqual(360);
      }
    }
  });

  it('2G cells have qhyst_db = 0', () => {
    const cells = generateSampleCells('large');
    const g2 = cells.filter((c) => c.technology === '2G');
    for (const cell of g2) {
      expect(cell.qhyst_db).toBe(0);
    }
  });

  it('all cell IDs are unique', () => {
    const cells = generateSampleCells('large');
    const ids = new Set(cells.map((c) => c.cell_id));
    expect(ids.size).toBe(cells.length);
  });

  it('cell IDs include region prefix', () => {
    const cells = generateSampleCells('medium');
    for (const cell of cells) {
      expect(cell.cell_id).toMatch(/^TLV-G[2345]-\d{3}$/);
    }
  });
});
