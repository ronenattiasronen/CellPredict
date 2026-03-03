// ============================================================
// Range Estimator — Estimate maximum coverage range
// ============================================================
// Uses binary search with the full path loss engine for accurate
// range estimation, including environment-specific hard caps.

import type { EnvironmentType } from '../../models/types.js';
import { calculatePathLoss } from './pathLossEngine.js';

/** Hard caps on max range by environment (km) */
const RANGE_CAPS: Record<string, number> = {
  dense_urban: 3,
  urban: 5,
  suburban: 8,
  rural: 12,
};

/**
 * Estimate the maximum range (in km) at which a transmitter's signal
 * would still be above the receiver sensitivity threshold.
 *
 * Uses binary search with the full path loss engine (Hata/COST-231/FSPL
 * with low-height correction) for accurate estimation.
 *
 * @returns Max range in km, capped by environment type
 */
export function estimateMaxRange(params: {
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  frequency_mhz: number;
  sensitivity_dbm: number;
  environmentType: EnvironmentType;
  additional_losses_db?: number;
  antenna_height_m?: number;
}): number {
  const {
    tx_power_dbm,
    antenna_gain_dbi,
    frequency_mhz,
    sensitivity_dbm,
    environmentType,
    additional_losses_db = 0,
    antenna_height_m = 30,
  } = params;

  const envCap = RANGE_CAPS[environmentType] ?? 12;
  const maxAllowablePathLoss = tx_power_dbm + antenna_gain_dbi - sensitivity_dbm - additional_losses_db;

  // Binary search for the distance where path loss equals max allowable
  let lo = 0.1; // 100m minimum
  let hi = envCap;

  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const plResult = calculatePathLoss({
      frequency_mhz,
      hb_m: antenna_height_m,
      hm_m: 1.5,
      distance_km: mid,
      environmentType,
    });

    if (plResult.pathLoss_dB < maxAllowablePathLoss) {
      lo = mid; // can still go further
    } else {
      hi = mid; // too far
    }
  }

  const estimatedRange = (lo + hi) / 2;

  // Apply environment cap and minimum 0.5 km
  return Math.max(0.5, Math.min(estimatedRange, envCap));
}
