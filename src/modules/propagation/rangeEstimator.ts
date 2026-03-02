// ============================================================
// Range Estimator — Estimate maximum coverage range
// ============================================================
// Uses FSPL to approximate max distance where RSS stays above
// receiver sensitivity. This is a conservative upper bound.

import type { EnvironmentType } from '../../models/types.js';
import { FSPL_URBAN_MARGINS } from '../../constants/propagationConstants.js';

/**
 * Estimate the maximum range (in km) at which a transmitter's signal
 * would still be above the receiver sensitivity threshold.
 *
 * Uses FSPL inversion:
 *   FSPL = 20*log10(d_m) + 20*log10(f_mhz) - 27.55
 *   maxPathLoss = txPower + txGain - sensitivity
 *   d_m = 10^((maxPathLoss - margin - 20*log10(f_mhz) + 27.55) / 20)
 *
 * @returns Max range in km, capped at 20 km (Hata model limit)
 */
export function estimateMaxRange(params: {
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  frequency_mhz: number;
  sensitivity_dbm: number;
  environmentType: EnvironmentType;
  additional_losses_db?: number;
}): number {
  const {
    tx_power_dbm,
    antenna_gain_dbi,
    frequency_mhz,
    sensitivity_dbm,
    environmentType,
    additional_losses_db = 0,
  } = params;

  const urbanMargin = FSPL_URBAN_MARGINS[environmentType] ?? 12;
  const maxPathLoss = tx_power_dbm + antenna_gain_dbi - sensitivity_dbm - additional_losses_db;
  const freqTerm = 20 * Math.log10(Math.max(frequency_mhz, 1));

  const exponent = (maxPathLoss - urbanMargin - freqTerm + 27.55) / 20;
  const distance_m = Math.pow(10, exponent);
  const distance_km = distance_m / 1000;

  // Cap at 20 km (Hata model practical limit) and min 1 km
  return Math.max(1, Math.min(distance_km, 20));
}
