// ============================================================
// Statistics Engine — Compute analysis statistics from results
// ============================================================

import type { GridPointResult, AnalysisStatistics, AreaBreakdown } from '../../../models/types.js';

/**
 * Compute analysis statistics from an array of comparison results.
 */
export function computeStatistics(results: GridPointResult[]): AnalysisStatistics {
  if (results.length === 0) {
    return {
      success_rate_percent: 0,
      median_margin_db: 0,
      p5_margin_db: 0,
      p95_margin_db: 0,
      area_breakdown: {
        excellent_percent: 0,
        good_percent: 0,
        marginal_percent: 0,
        partial_percent: 0,
        failure_percent: 0,
      },
    };
  }

  const total = results.length;

  // Count successes and collect margins
  let successCount = 0;
  let excellentCount = 0;
  let goodCount = 0;
  let marginalCount = 0;
  let partialCount = 0;
  let failureCount = 0;

  const margins: number[] = [];

  for (const r of results) {
    const margin = r.margin_db ?? 0;
    margins.push(margin);

    if (r.decision_result === 'SUCCESS') {
      successCount++;
      if (margin > 10) excellentCount++;
      else if (margin > 5) goodCount++;
      else marginalCount++;
    } else if (r.decision_result === 'PARTIAL') {
      partialCount++;
    } else {
      failureCount++;
    }
  }

  // Sort margins for percentile calculation
  margins.sort((a, b) => a - b);

  const area_breakdown: AreaBreakdown = {
    excellent_percent: (excellentCount / total) * 100,
    good_percent: (goodCount / total) * 100,
    marginal_percent: (marginalCount / total) * 100,
    partial_percent: (partialCount / total) * 100,
    failure_percent: (failureCount / total) * 100,
  };

  return {
    success_rate_percent: (successCount / total) * 100,
    median_margin_db: percentile(margins, 50),
    p5_margin_db: percentile(margins, 5),
    p95_margin_db: percentile(margins, 95),
    area_breakdown,
  };
}

/**
 * Calculate a percentile from a sorted array.
 */
function percentile(sortedArr: number[], p: number): number {
  if (sortedArr.length === 0) return 0;
  if (sortedArr.length === 1) return sortedArr[0];

  const index = (p / 100) * (sortedArr.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  if (upper >= sortedArr.length) return sortedArr[sortedArr.length - 1];

  return sortedArr[lower] * (1 - weight) + sortedArr[upper] * weight;
}
