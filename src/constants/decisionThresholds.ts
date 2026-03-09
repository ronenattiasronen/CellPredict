// ============================================================
// Decision & Confidence Margin Thresholds
// ============================================================

import type { ConfidenceLevel, ComparisonConfig } from '../models/types.js';

/** Confidence margin classification based on delta dB */
export const CONFIDENCE_MARGIN_THRESHOLDS: {
  min: number;
  level: ConfidenceLevel;
  label: string;
}[] = [
  { min: 10, level: 'high', label: 'High confidence' },
  { min: 5, level: 'medium', label: 'Medium confidence' },
  { min: 0, level: 'low', label: 'Low confidence' },
];

/**
 * Classify the confidence level based on the margin delta in dB.
 */
export function classifyMarginConfidence(margin_db: number): ConfidenceLevel {
  if (margin_db > 10) return 'high';
  if (margin_db > 5) return 'medium';
  return 'low';
}

/** Default grid resolution in meters */
export const DEFAULT_GRID_RESOLUTION_M = 50;

/** Minimum number of cells for 2G decision (compare against 4th strongest) */
export const MIN_CELLS_FOR_2G_DECISION = 4;

/** The index of the cell to compare against in 2G (0-indexed) */
export const CELL_RANK_2G = 3; // 4th cell (0-indexed)

/** Default comparison configuration (matches original hardcoded behavior) */
export const DEFAULT_COMPARISON_CONFIG: ComparisonConfig = {
  cellRank2G: 4,
  requirePowerCondition: true,
  requireQhystCondition: true,
};
