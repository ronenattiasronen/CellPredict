import { describe, it, expect } from 'vitest';
import { computeStatistics } from '../../../../modules/prediction/comparison/statisticsEngine.js';
import type { GridPointResult } from '../../../../models/types.js';

function makeResult(decision: 'SUCCESS' | 'PARTIAL' | 'FAILURE', margin: number): GridPointResult {
  return {
    lat: 0,
    lng: 0,
    serving_cell_id: 'X',
    serving_sector_id: 'X-S1',
    serving_cell_rss_dbm: -70,
    system_rss_dbm: -70 + margin,
    decision_result: decision,
    margin_db: margin,
    confidence: 'high',
    confidence_notes: [],
    neighboring_cells: [],
  };
}

describe('computeStatistics', () => {
  it('handles empty results', () => {
    const stats = computeStatistics([]);
    expect(stats.success_rate_percent).toBe(0);
    expect(stats.median_margin_db).toBe(0);
  });

  it('computes 100% success rate when all succeed', () => {
    const results = [
      makeResult('SUCCESS', 15),
      makeResult('SUCCESS', 8),
      makeResult('SUCCESS', 3),
    ];
    const stats = computeStatistics(results);
    expect(stats.success_rate_percent).toBeCloseTo(100);
  });

  it('computes correct success rate', () => {
    const results = [
      makeResult('SUCCESS', 12),
      makeResult('SUCCESS', 7),
      makeResult('FAILURE', -5),
      makeResult('PARTIAL', 3),
    ];
    const stats = computeStatistics(results);
    expect(stats.success_rate_percent).toBeCloseTo(50); // 2 out of 4
  });

  it('computes area breakdown', () => {
    const results = [
      makeResult('SUCCESS', 15),  // excellent
      makeResult('SUCCESS', 7),   // good
      makeResult('SUCCESS', 3),   // marginal
      makeResult('PARTIAL', 2),   // partial
      makeResult('FAILURE', -5),  // failure
    ];
    const stats = computeStatistics(results);
    expect(stats.area_breakdown.excellent_percent).toBeCloseTo(20);
    expect(stats.area_breakdown.good_percent).toBeCloseTo(20);
    expect(stats.area_breakdown.marginal_percent).toBeCloseTo(20);
    expect(stats.area_breakdown.partial_percent).toBeCloseTo(20);
    expect(stats.area_breakdown.failure_percent).toBeCloseTo(20);
  });

  it('computes median margin', () => {
    const results = [
      makeResult('SUCCESS', 10),
      makeResult('SUCCESS', 5),
      makeResult('FAILURE', -3),
    ];
    const stats = computeStatistics(results);
    expect(stats.median_margin_db).toBeCloseTo(5, 0);
  });

  it('computes P5 and P95', () => {
    const results = Array.from({ length: 100 }, (_, i) =>
      makeResult(i < 70 ? 'SUCCESS' : 'FAILURE', i - 30),
    );
    const stats = computeStatistics(results);
    expect(stats.p5_margin_db).toBeLessThan(stats.median_margin_db);
    expect(stats.p95_margin_db).toBeGreaterThan(stats.median_margin_db);
  });
});
