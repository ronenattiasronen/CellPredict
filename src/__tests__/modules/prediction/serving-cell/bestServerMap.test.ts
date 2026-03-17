import { describe, it, expect, vi } from 'vitest';
import {
  generateBestServerMap,
  generateBestServerMapAsync,
} from '../../../../modules/prediction/serving-cell/bestServerMap.js';
import type { Cell, GeoPoint } from '../../../../models/types.js';

// ---- Test Fixtures ----

const cells: Cell[] = [
  {
    cell_id: 'CELL-A',
    name: 'Cell A',
    latitude: 32.075,
    longitude: 34.780,
    network: 'Cellcom',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 45,
    tx_power_dbm: 43,
    antenna_gain_dbi: 18,
    mechanical_tilt: 2,
    electrical_tilt: 4,
    sectors: [
      { sector_id: 'CELL-A-S1', azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      { sector_id: 'CELL-A-S2', azimuth_deg: 120, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      { sector_id: 'CELL-A-S3', azimuth_deg: 240, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
    ],
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
  },
  {
    cell_id: 'CELL-B',
    name: 'Cell B',
    latitude: 32.085,
    longitude: 34.790,
    network: 'Partner',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 40,
    tx_power_dbm: 43,
    antenna_gain_dbi: 17,
    mechanical_tilt: 3,
    electrical_tilt: 5,
    sectors: [
      { sector_id: 'CELL-B-S1', azimuth_deg: 0, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      { sector_id: 'CELL-B-S2', azimuth_deg: 120, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
      { sector_id: 'CELL-B-S3', azimuth_deg: 240, beamwidth_deg: 65, vertical_beamwidth_deg: 7 },
    ],
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
  },
];

const params = {
  environmentType: 'urban' as const,
  reliabilityPercent: 90 as const,
  hm_m: 1.5,
};

function makeGrid(count: number): GeoPoint[] {
  const points: GeoPoint[] = [];
  for (let i = 0; i < count; i++) {
    points.push({
      lat: 32.070 + i * 0.001,
      lng: 34.780 + i * 0.001,
    });
  }
  return points;
}

// ---- Tests ----

describe('generateBestServerMapAsync', () => {
  it('returns identical results to sync version', async () => {
    const grid = makeGrid(10);

    const syncResults = generateBestServerMap(grid, cells, params);
    const asyncResults = await generateBestServerMapAsync(grid, cells, params);

    expect(asyncResults).toEqual(syncResults);
  });

  it('calls onProgress with increasing percentages', async () => {
    const grid = makeGrid(250);
    const progressValues: number[] = [];

    await generateBestServerMapAsync(
      grid,
      cells,
      params,
      undefined,
      undefined,
      (percent) => progressValues.push(percent),
      100,
    );

    // Should have 3 chunks: 100, 200, 250
    expect(progressValues.length).toBe(3);
    // Values should be increasing
    for (let i = 1; i < progressValues.length; i++) {
      expect(progressValues[i]).toBeGreaterThanOrEqual(progressValues[i - 1]);
    }
    // Last value should be 100%
    expect(progressValues[progressValues.length - 1]).toBe(100);
  });

  it('handles empty grid', async () => {
    const results = await generateBestServerMapAsync([], cells, params);
    expect(results).toEqual([]);
  });

  it('handles single point', async () => {
    const grid = makeGrid(1);
    const progressValues: number[] = [];

    const results = await generateBestServerMapAsync(
      grid,
      cells,
      params,
      undefined,
      undefined,
      (percent) => progressValues.push(percent),
    );

    expect(results).toHaveLength(1);
    expect(results[0].serving_cell_id).toBeTruthy();
    expect(progressValues).toContain(100);
  });

  it('respects custom chunkSize', async () => {
    const grid = makeGrid(50);
    const progressValues: number[] = [];

    await generateBestServerMapAsync(
      grid,
      cells,
      params,
      undefined,
      undefined,
      (percent) => progressValues.push(percent),
      25, // chunkSize = 25
    );

    // 50 points / 25 chunk = 2 chunks
    expect(progressValues.length).toBe(2);
  });

  it('yields to event loop between chunks', async () => {
    const grid = makeGrid(200);
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');

    await generateBestServerMapAsync(
      grid,
      cells,
      params,
      undefined,
      undefined,
      undefined,
      100,
    );

    // Should have yielded at least once (between chunk 1 and chunk 2)
    const zeroDelayCallCount = setTimeoutSpy.mock.calls.filter(
      (call) => call[1] === 0,
    ).length;
    expect(zeroDelayCallCount).toBeGreaterThanOrEqual(1);

    setTimeoutSpy.mockRestore();
  });
});
