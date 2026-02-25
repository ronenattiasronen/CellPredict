// ============================================================
// Confidence Scorer — Aggregate confidence from checks
// ============================================================

import type { ConfidenceCheck, ConfidenceLevel, ConfidenceSummary } from '../../models/types.js';

/** Confidence level severity ordering */
const SEVERITY: Record<ConfidenceLevel, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Score overall confidence from a list of individual checks.
 * Overall confidence = worst (lowest) individual check level.
 * If no checks (all parameters valid), confidence is HIGH.
 */
export function scoreConfidence(checks: ConfidenceCheck[]): ConfidenceSummary {
  if (checks.length === 0) {
    return { overall: 'high', checks };
  }

  let worst: ConfidenceLevel = 'high';
  for (const check of checks) {
    if (SEVERITY[check.level] > SEVERITY[worst]) {
      worst = check.level;
    }
  }

  return { overall: worst, checks };
}
