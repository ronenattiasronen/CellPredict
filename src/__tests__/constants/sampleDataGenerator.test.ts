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

  it('all cells have valid coordinates in one of 3 regions', () => {
    const cells = generateSampleCells('large');
    const regionBounds = REGIONS.map((r) => ({
      latMin: r.latMin - 0.01,
      latMax: r.latMax + 0.01,
      lngMin: r.lngMin - 0.01,
      lngMax: r.lngMax + 0.01,
    }));
    for (const cell of cells) {
      const inRegion = regionBounds.some(
        (b) =>
          cell.latitude >= b.latMin &&
          cell.latitude <= b.latMax &&
          cell.longitude >= b.lngMin &&
          cell.longitude <= b.lngMax,
      );
      expect(inRegion).toBe(true);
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

  it('distributes cells across all 3 regions', () => {
    const cells = generateSampleCells('large');
    const tlv = cells.filter((c) => c.cell_id.startsWith('TLV-'));
    const gaza = cells.filter((c) => c.cell_id.startsWith('GAZA-'));
    const wb = cells.filter((c) => c.cell_id.startsWith('WB-'));

    expect(tlv.length).toBeGreaterThan(0);
    expect(gaza.length).toBeGreaterThan(0);
    expect(wb.length).toBeGreaterThan(0);

    const total = cells.length;
    // Each region should have between 25% and 40% of cells
    for (const regionCells of [tlv, gaza, wb]) {
      expect(regionCells.length / total).toBeGreaterThan(0.25);
      expect(regionCells.length / total).toBeLessThan(0.40);
    }
  });

  it('cell IDs include region prefix', () => {
    const cells = generateSampleCells('medium');
    for (const cell of cells) {
      expect(cell.cell_id).toMatch(/^(TLV|GAZA|WB)-G[2345]-\d{3}$/);
    }
  });
});
