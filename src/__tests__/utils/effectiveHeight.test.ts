import { describe, it, expect } from 'vitest';
import { computeEffectiveHeight } from '../../utils/effectiveHeight.js';
import type { Cell } from '../../models/types.js';

function makeCell(antenna_height_m: number, elevation_m?: number): Cell {
  return {
    cell_id: 'test',
    name: 'Test Cell',
    latitude: 32.07,
    longitude: 34.78,
    network: 'Cellcom',
    technology: '4G',
    frequency_mhz: 1850,
    antenna_height_m,
    tx_power_dbm: 46,
    antenna_gain_dbi: 17,
    mechanical_tilt: 2,
    electrical_tilt: 4,
    sectors: [],
    qhyst_db: 3,
    qrxlevmin_dbm: -140,
    elevation_m,
  };
}

describe('computeEffectiveHeight', () => {
  it('falls back to antenna_height_m when no elevation data', () => {
    const cell = makeCell(35);
    expect(computeEffectiveHeight(cell, null)).toBe(35);
  });

  it('falls back to antenna_height_m when cell has no elevation', () => {
    const cell = makeCell(35);
    expect(computeEffectiveHeight(cell, 50)).toBe(35);
  });

  it('computes effective height from elevation difference', () => {
    const cell = makeCell(35, 100); // Cell at 100m ASL
    expect(computeEffectiveHeight(cell, 50)).toBe(50); // Receiver at 50m ASL → 50m effective
  });

  it('returns minimum 1m for underground cases', () => {
    const cell = makeCell(35, 50);
    expect(computeEffectiveHeight(cell, 60)).toBe(1); // Cell lower than receiver
  });

  it('handles zero receiver elevation', () => {
    const cell = makeCell(35, 100);
    expect(computeEffectiveHeight(cell, 0)).toBe(100);
  });

  it('handles equal elevations', () => {
    const cell = makeCell(35, 50);
    expect(computeEffectiveHeight(cell, 50)).toBe(1); // Minimum height
  });
});
