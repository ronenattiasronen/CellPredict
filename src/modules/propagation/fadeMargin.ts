// ============================================================
// Fade Margin Module
// ============================================================

import type { ReliabilityLevel } from '../../models/types.js';
import { FADE_MARGIN_TABLE } from '../../constants/fadeMarginTable.js';

/**
 * Get the fade margin in dB for a given reliability percentage.
 */
export function getFadeMargin(reliabilityPercent: ReliabilityLevel): number {
  return FADE_MARGIN_TABLE[reliabilityPercent];
}

/**
 * Apply fade margin to an RSS value.
 * RSS_effective = RSS_predicted - Fade_Margin
 */
export function applyFadeMargin(
  rss_dbm: number,
  reliabilityPercent: ReliabilityLevel,
): number {
  return rss_dbm - getFadeMargin(reliabilityPercent);
}
