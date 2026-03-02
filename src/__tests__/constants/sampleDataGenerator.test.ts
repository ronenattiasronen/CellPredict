import { describe, it, expect } from 'vitest';
import { generateSampleCells, SAMPLE_CELLS } from '../../constants/sampleData.js';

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

  it('all cells have valid coordinates in Tel Aviv area', () => {
    const cells = generateSampleCells('large');
    for (const cell of cells) {
      expect(cell.latitude).toBeGreaterThanOrEqual(32.0);
      expect(cell.latitude).toBeLessThanOrEqual(32.15);
      expect(cell.longitude).toBeGreaterThanOrEqual(34.70);
      expect(cell.longitude).toBeLessThanOrEqual(34.85);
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
});
