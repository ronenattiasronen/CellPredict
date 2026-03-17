import { describe, it, expect } from 'vitest';
import {
  runComparisonFromModule1,
  runComparisonFromModule1Async,
  runComparisonAtPoint,
} from '../../../../modules/prediction/comparison/comparisonEngine.js';
import type {
  Cell,
  SystemProfile,
  GeoPoint,
  GridPointResult,
} from '../../../../models/types.js';

// ---- Test Fixtures ----

function makeCell(overrides: Partial<Cell> & { cell_id: string }): Cell {
  return {
    name: overrides.cell_id,
    latitude: 32.07,
    longitude: 34.78,
    network: 'Cellcom',
    technology: '4G',
    frequency_mhz: 1800,
    antenna_height_m: 30,
    tx_power_dbm: 43,
    antenna_gain_dbi: 18,
    mechanical_tilt: 0,
    electrical_tilt: 2,
    sectors: [
      {
        sector_id: `${overrides.cell_id}-S1`,
        azimuth_deg: 0,
        beamwidth_deg: 65,
        vertical_beamwidth_deg: 7,
      },
    ],
    qhyst_db: 4,
    qrxlevmin_dbm: -110,
    ...overrides,
  };
}

const testSystem: SystemProfile = {
  system_id: 'sys-1',
  name: 'CSS System',
  tx_power_dbm: 30,
  antenna_gain_dbi: 3,
  antenna_height_m: 2,
  frequency_mhz: 900,
  technology: '4G',
  beamwidth_deg: 360,
  azimuth_deg: null,
  qhyst_db: 6,
  sensitivity_dbm: -110,
  additional_losses_db: 0,
};

const testCells: Cell[] = [
  makeCell({ cell_id: 'CELL-A', qhyst_db: 4, latitude: 32.071, longitude: 34.781 }),
  makeCell({ cell_id: 'CELL-B', qhyst_db: 3, latitude: 32.073, longitude: 34.783 }),
  makeCell({ cell_id: 'CELL-C', qhyst_db: 5, latitude: 32.069, longitude: 34.779 }),
];

const defaultParams = {
  environmentType: 'urban' as const,
  reliabilityPercent: 90 as const,
  hm_m: 1.5,
  technology: '4G' as const,
};

function makeModule1Result(
  lat: number,
  lng: number,
  servingId: string,
  servingRss: number,
  neighbors: Array<{ cell_id: string; rss_dbm: number }> = [],
): GridPointResult {
  return {
    lat,
    lng,
    serving_cell_id: servingId,
    serving_sector_id: `${servingId}-S1`,
    serving_cell_rss_dbm: servingRss,
    confidence: 'high',
    confidence_notes: [],
    neighboring_cells: neighbors.map((n) => ({
      cell_id: n.cell_id,
      sector_id: `${n.cell_id}-S1`,
      rss_dbm: n.rss_dbm,
      distance_km: 1,
    })),
  };
}

// ---- Tests ----

describe('comparisonEngine', () => {
  describe('runComparisonFromModule1', () => {
    it('returns empty array for empty Module 1 results', () => {
      const results = runComparisonFromModule1(
        [],
        { lat: 32.07, lng: 34.78 },
        testCells,
        testSystem,
        defaultParams,
      );
      expect(results).toEqual([]);
    });

    it('preserves grid point coordinates from Module 1', () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -70),
        makeModule1Result(32.075, 34.785, 'CELL-B', -80),
      ];

      const results = runComparisonFromModule1(
        module1Results,
        { lat: 32.072, lng: 34.782 },
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results).toHaveLength(2);
      expect(results[0].lat).toBe(32.070);
      expect(results[0].lng).toBe(34.780);
      expect(results[1].lat).toBe(32.075);
      expect(results[1].lng).toBe(34.785);
    });

    it('populates decision_result and margin_db for each point', () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -70),
      ];

      const results = runComparisonFromModule1(
        module1Results,
        { lat: 32.070, lng: 34.780 },
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results).toHaveLength(1);
      expect(results[0].decision_result).toBeDefined();
      expect(['SUCCESS', 'PARTIAL', 'FAILURE']).toContain(results[0].decision_result);
      expect(results[0].margin_db).toBeDefined();
      expect(typeof results[0].margin_db).toBe('number');
    });

    it('populates system_rss_dbm for each point', () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -70),
        makeModule1Result(32.072, 34.782, 'CELL-B', -75),
      ];

      const results = runComparisonFromModule1(
        module1Results,
        { lat: 32.071, lng: 34.781 },
        testCells,
        testSystem,
        defaultParams,
      );

      for (const r of results) {
        expect(r.system_rss_dbm).toBeDefined();
        expect(typeof r.system_rss_dbm).toBe('number');
        expect(r.system_rss_dbm).toBeLessThan(0); // RSS is always negative
      }
    });

    it('produces non-binary results with varied serving cell strengths', () => {
      // Create grid points with a mix of strong and weak serving cells
      const module1Results = [
        // Strong serving cell → system likely fails (harder to beat)
        makeModule1Result(32.070, 34.780, 'CELL-A', -55),
        makeModule1Result(32.071, 34.781, 'CELL-A', -58),
        // Medium serving cell
        makeModule1Result(32.072, 34.782, 'CELL-B', -75),
        makeModule1Result(32.073, 34.783, 'CELL-B', -78),
        // Weak serving cell → system likely succeeds (easy to beat)
        makeModule1Result(32.074, 34.784, 'CELL-C', -95),
        makeModule1Result(32.075, 34.785, 'CELL-C', -100),
      ];

      // Deploy system close to the grid
      const deploymentPoint: GeoPoint = { lat: 32.072, lng: 34.782 };

      const results = runComparisonFromModule1(
        module1Results,
        deploymentPoint,
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results).toHaveLength(6);

      // Count outcomes — with varied serving cells, we expect a mix
      const successes = results.filter((r) => r.decision_result === 'SUCCESS').length;
      const failures = results.filter((r) => r.decision_result === 'FAILURE').length;

      // There should be at least some of each (not all 0% or 100%)
      // Weak serving cells should give system advantage → SUCCESS
      // Strong serving cells should give system disadvantage → FAILURE/PARTIAL
      expect(successes).toBeGreaterThan(0);
      expect(failures).toBeGreaterThan(0);
    });

    it('system RSS varies with distance from deployment point', () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -80), // close
        makeModule1Result(32.080, 34.790, 'CELL-A', -80), // far
      ];

      const deploymentPoint: GeoPoint = { lat: 32.070, lng: 34.780 }; // at first point

      const results = runComparisonFromModule1(
        module1Results,
        deploymentPoint,
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results).toHaveLength(2);
      // Near point should have stronger system RSS than far point
      expect(results[0].system_rss_dbm!).toBeGreaterThan(results[1].system_rss_dbm!);
    });

    it('uses correct Qhyst from cell lookup', () => {
      // CELL-B has qhyst_db = 3 (lower threshold → easier for system)
      const module1WithCellB = [
        makeModule1Result(32.070, 34.780, 'CELL-B', -80),
      ];
      // CELL-C has qhyst_db = 5 (higher threshold → harder for system)
      const module1WithCellC = [
        makeModule1Result(32.070, 34.780, 'CELL-C', -80),
      ];

      const deploymentPoint: GeoPoint = { lat: 32.070, lng: 34.780 };

      const resultsB = runComparisonFromModule1(
        module1WithCellB,
        deploymentPoint,
        testCells,
        testSystem,
        defaultParams,
      );
      const resultsC = runComparisonFromModule1(
        module1WithCellC,
        deploymentPoint,
        testCells,
        testSystem,
        defaultParams,
      );

      // Same location, same RSS — but different Qhyst
      // CELL-B (Qhyst=3): margin = systemRss - (serving + 3)
      // CELL-C (Qhyst=5): margin = systemRss - (serving + 5)
      // So CELL-B result should have higher margin (2 dB more)
      expect(resultsB[0].margin_db! - resultsC[0].margin_db!).toBeCloseTo(2, 0);
    });

    it('skips points with empty serving_cell_id', () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -70),
        { ...makeModule1Result(32.071, 34.781, '', -999) }, // empty serving cell
        makeModule1Result(32.072, 34.782, 'CELL-B', -75),
      ];

      const results = runComparisonFromModule1(
        module1Results,
        { lat: 32.071, lng: 34.781 },
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results).toHaveLength(2); // skipped the empty one
    });

    it('defaults Qhyst to 4 for unknown serving cell', () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-UNKNOWN', -80),
      ];

      const results = runComparisonFromModule1(
        module1Results,
        { lat: 32.070, lng: 34.780 },
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results).toHaveLength(1);
      // With default Qhyst=4, margin = systemRss - (serving + 4)
      // We can't check exact value but it should be defined
      expect(results[0].margin_db).toBeDefined();
      expect(results[0].decision_result).toBeDefined();
    });

    it('preserves neighboring cells from Module 1 data', () => {
      const neighbors = [
        { cell_id: 'CELL-B', rss_dbm: -82 },
        { cell_id: 'CELL-C', rss_dbm: -90 },
      ];
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -70, neighbors),
      ];

      const results = runComparisonFromModule1(
        module1Results,
        { lat: 32.071, lng: 34.781 },
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results[0].neighboring_cells).toHaveLength(2);
      expect(results[0].neighboring_cells[0].cell_id).toBe('CELL-B');
      expect(results[0].neighboring_cells[1].cell_id).toBe('CELL-C');
    });
  });

  describe('runComparisonFromModule1Async', () => {
    it('returns identical results to sync version', async () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -70),
        makeModule1Result(32.075, 34.785, 'CELL-B', -80),
        makeModule1Result(32.072, 34.782, 'CELL-C', -75),
      ];
      const deploymentPoint = { lat: 32.072, lng: 34.782 };

      const syncResults = runComparisonFromModule1(
        module1Results, deploymentPoint, testCells, testSystem, defaultParams,
      );
      const asyncResults = await runComparisonFromModule1Async(
        module1Results, deploymentPoint, testCells, testSystem, defaultParams,
      );

      expect(asyncResults).toEqual(syncResults);
    });

    it('calls onProgress with increasing percentages', async () => {
      // Create 250 module1 results
      const module1Results = Array.from({ length: 250 }, (_, i) =>
        makeModule1Result(32.070 + i * 0.0001, 34.780 + i * 0.0001, 'CELL-A', -70 - (i % 30)),
      );
      const progressValues: number[] = [];

      await runComparisonFromModule1Async(
        module1Results,
        { lat: 32.072, lng: 34.782 },
        testCells,
        testSystem,
        defaultParams,
        undefined,
        undefined,
        (percent) => progressValues.push(percent),
        100,
      );

      expect(progressValues.length).toBe(3); // 100, 200, 250
      expect(progressValues[progressValues.length - 1]).toBe(100);
      for (let i = 1; i < progressValues.length; i++) {
        expect(progressValues[i]).toBeGreaterThanOrEqual(progressValues[i - 1]);
      }
    });

    it('returns empty array for empty Module 1 results', async () => {
      const results = await runComparisonFromModule1Async(
        [],
        { lat: 32.07, lng: 34.78 },
        testCells,
        testSystem,
        defaultParams,
      );
      expect(results).toEqual([]);
    });

    it('skips points with empty serving_cell_id', async () => {
      const module1Results = [
        makeModule1Result(32.070, 34.780, 'CELL-A', -70),
        { ...makeModule1Result(32.071, 34.781, '', -999) },
        makeModule1Result(32.072, 34.782, 'CELL-B', -75),
      ];

      const results = await runComparisonFromModule1Async(
        module1Results,
        { lat: 32.071, lng: 34.781 },
        testCells,
        testSystem,
        defaultParams,
      );

      expect(results).toHaveLength(2);
    });
  });

  describe('runComparisonAtPoint', () => {
    it('returns valid decision result for target-deployment pair', () => {
      const targetPoint: GeoPoint = { lat: 32.070, lng: 34.780 };
      const deploymentPoint: GeoPoint = { lat: 32.071, lng: 34.781 };

      const result = runComparisonAtPoint(
        targetPoint,
        deploymentPoint,
        testCells,
        testSystem,
        defaultParams,
      );

      expect(result.lat).toBe(targetPoint.lat);
      expect(result.lng).toBe(targetPoint.lng);
      expect(result.decision_result).toBeDefined();
      expect(['SUCCESS', 'PARTIAL', 'FAILURE']).toContain(result.decision_result);
      expect(result.margin_db).toBeDefined();
      expect(result.system_rss_dbm).toBeDefined();
      expect(result.serving_cell_id).toBeTruthy();
    });
  });
});
