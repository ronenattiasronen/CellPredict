// ============================================================
// Free Space Path Loss (FSPL) — Fallback Model
// ============================================================

import type { EnvironmentType } from '../../models/types.js';
import { log10 } from '../../utils/mathUtils.js';
import { FSPL_URBAN_MARGINS } from '../../constants/propagationConstants.js';

/**
 * Calculate Free Space Path Loss.
 *
 * FSPL(dB) = 20*log10(d_m) + 20*log10(f_mhz) - 27.55
 *
 * NOTE: Distance is in METERS (not km like Hata)
 *
 * @param distance_m - Distance in meters
 * @param frequency_mhz - Frequency in MHz
 * @returns Path loss in dB
 */
export function fsplPathLoss(distance_m: number, frequency_mhz: number): number {
  const dClamped = Math.max(distance_m, 1); // avoid log(0)
  return 20 * log10(dClamped) + 20 * log10(frequency_mhz) - 27.55;
}

/**
 * FSPL with urban environment margin.
 * Used as fallback when Hata/COST-231 parameters are out of range
 * (e.g., antenna height < 10m).
 *
 * Margins:
 *   dense_urban/urban: +12 dB
 *   suburban: +8 dB
 *   rural: +3 dB
 */
export function fsplWithMargin(
  distance_m: number,
  frequency_mhz: number,
  environmentType: EnvironmentType,
): number {
  const baseLoss = fsplPathLoss(distance_m, frequency_mhz);
  const margin = FSPL_URBAN_MARGINS[environmentType] ?? 0;
  return baseLoss + margin;
}
