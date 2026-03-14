import type { Cell } from '../models/types.js';

/**
 * Compute effective antenna height for propagation calculations.
 * When both cell elevation and receiver elevation are available,
 * returns the height difference (effective height above local terrain).
 * Falls back to antenna_height_m when elevation data is unavailable.
 */
export function computeEffectiveHeight(
  cell: Cell,
  receiverElevation_m: number | null,
): number {
  if (cell.elevation_m != null && receiverElevation_m != null) {
    const effectiveHeight = cell.elevation_m - receiverElevation_m;
    // Ensure minimum height of 1m (can't be underground)
    return Math.max(effectiveHeight, 1);
  }
  return cell.antenna_height_m;
}
