// ============================================================
// RSS (Received Signal Strength) Calculator
// ============================================================

import type { EnvironmentType, ReliabilityLevel, RSSResult } from '../../models/types.js';
import { calculatePathLoss } from './pathLossEngine.js';
import { sectorGainFactor } from './sectorGain.js';
import { getFadeMargin } from './fadeMargin.js';

export interface RSSParams {
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  frequency_mhz: number;
  hb_m: number;
  hm_m: number;
  distance_km: number;
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  additional_losses_db: number;
  bearingToPoint: number;
  sectorAzimuth: number;
  beamwidth: number;
  /** Optional building obstruction loss (dB). Default 0. */
  building_loss_db?: number;
  /** Optional terrain diffraction loss (dB). Default 0. */
  terrain_loss_db?: number;
}

/**
 * Calculate the Received Signal Strength at a point.
 *
 * RSS(dBm) = Tx_Power + Antenna_Gain - Path_Loss - Additional_Losses
 *            + Sector_Gain_Factor - Fade_Margin - Building_Loss - Terrain_Loss
 *
 * Returns full breakdown of all intermediate values for explainability.
 */
export function calculateRSS(params: RSSParams): RSSResult {
  const {
    tx_power_dbm,
    antenna_gain_dbi,
    frequency_mhz,
    hb_m,
    hm_m,
    distance_km,
    environmentType,
    reliabilityPercent,
    additional_losses_db,
    bearingToPoint,
    sectorAzimuth,
    beamwidth,
    building_loss_db = 0,
    terrain_loss_db = 0,
  } = params;

  // 1. Path Loss
  const plResult = calculatePathLoss({
    frequency_mhz,
    hb_m,
    hm_m,
    distance_km,
    environmentType,
  });

  // 2. Sector Gain
  const sectorGain_dB = sectorGainFactor(bearingToPoint, sectorAzimuth, beamwidth);

  // 3. Fade Margin
  const fadeMargin_dB = getFadeMargin(reliabilityPercent);

  // 4. RSS before fade margin
  const rss_before_margin_dbm =
    tx_power_dbm +
    antenna_gain_dbi -
    plResult.pathLoss_dB -
    additional_losses_db +
    sectorGain_dB -
    building_loss_db -
    terrain_loss_db;

  // 5. Final RSS with fade margin
  const rss_dbm = rss_before_margin_dbm - fadeMargin_dB;

  return {
    rss_dbm,
    rss_before_margin_dbm,
    pathLoss_dB: plResult.pathLoss_dB,
    sectorGain_dB,
    fadeMargin_dB,
    model: plResult.model,
    confidenceChecks: plResult.confidenceChecks,
  };
}
