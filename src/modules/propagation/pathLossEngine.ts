// ============================================================
// Unified Path Loss Engine
// ============================================================
// Auto-selects the appropriate model based on frequency and parameters.
// Falls back to FSPL for short distances. Uses clamped-Hata with
// low-height penalty for low antenna heights at longer distances.

import type { EnvironmentType, PathLossResult, ConfidenceCheck } from '../../models/types.js';
import { okumuraHataPathLoss } from './okumuraHata.js';
import { cost231PathLoss } from './cost231.js';
import { fsplWithMargin } from './fspl.js';
import { applyMorphologyCorrection } from './morphologyCorrection.js';
import {
  FREQUENCY_MODEL_THRESHOLD,
  FSPL_FALLBACK_THRESHOLDS,
} from '../../constants/propagationConstants.js';

export interface PathLossParams {
  frequency_mhz: number;
  hb_m: number;
  hm_m: number;
  distance_km: number;
  environmentType: EnvironmentType;
}

/** Minimum valid height for Hata/COST-231 models */
const HATA_MIN_HEIGHT_M = 30;

/**
 * Calculate path loss using the best available model.
 *
 * Model selection logic:
 * 1. If distance < 200m → FSPL + urban margin (Hata not valid at short distances)
 * 2. If hb < 10m AND distance >= 200m → Clamped-Hata (hb=30m) + low-height penalty
 * 3. If f < 1500 MHz → Okumura-Hata
 * 4. If f >= 1500 MHz → COST-231 Hata
 *
 * After model calculation, applies morphology correction for suburban/rural.
 */
export function calculatePathLoss(params: PathLossParams): PathLossResult {
  const { frequency_mhz, hb_m, hm_m, distance_km, environmentType } = params;

  const isShortDistance = distance_km < FSPL_FALLBACK_THRESHOLDS.criticalDistance_km;
  const isLowHeight = hb_m < FSPL_FALLBACK_THRESHOLDS.criticalHeight_m;

  // Short distance: always use FSPL (Hata not valid < 200m regardless of height)
  if (isShortDistance) {
    const distance_m = distance_km * 1000;
    const pathLoss_dB = fsplWithMargin(distance_m, frequency_mhz, environmentType);
    const confidenceChecks: ConfidenceCheck[] = [{
      parameter: 'd',
      value: distance_km,
      valid_range: { min: 1, max: 20 },
      level: 'low',
      message: `Distance ${(distance_km * 1000).toFixed(0)}m \u2014 below Hata minimum (1km). Using FSPL.`,
    }];

    if (isLowHeight) {
      confidenceChecks.push({
        parameter: 'hb',
        value: hb_m,
        valid_range: { min: 30, max: 200 },
        level: 'low',
        message: `Antenna height ${hb_m}m \u2014 below Hata range (30-200m). Using FSPL + urban margin.`,
      });
    }

    return { pathLoss_dB, model: 'fspl', confidenceChecks };
  }

  // Low antenna height + distance >= 200m: use clamped-Hata with penalty
  if (isLowHeight) {
    return calculateLowHeightPathLoss(params);
  }

  // Normal: select model by frequency
  if (frequency_mhz < FREQUENCY_MODEL_THRESHOLD) {
    // Okumura-Hata
    const result = okumuraHataPathLoss({
      frequency_mhz,
      hb_m,
      hm_m,
      distance_km,
      environmentType,
    });

    // Apply morphology correction for suburban/rural
    const correctedPL = applyMorphologyCorrection(
      result.pathLoss_dB,
      frequency_mhz,
      environmentType,
    );

    return {
      pathLoss_dB: correctedPL,
      model: 'okumura-hata',
      confidenceChecks: result.confidenceChecks,
    };
  } else {
    // COST-231 Hata
    const result = cost231PathLoss({
      frequency_mhz,
      hb_m,
      hm_m,
      distance_km,
      environmentType,
    });

    // Apply morphology correction for suburban/rural
    const correctedPL = applyMorphologyCorrection(
      result.pathLoss_dB,
      frequency_mhz,
      environmentType,
    );

    return {
      pathLoss_dB: correctedPL,
      model: 'cost231',
      confidenceChecks: result.confidenceChecks,
    };
  }
}

/**
 * For low antenna heights (< 10m, typical CSS systems at 1.5-3m):
 * Uses Hata/COST-231 with hb clamped to 30m (minimum valid value),
 * then adds a distance-dependent low-height correction penalty.
 *
 * The penalty accounts for increased ground clutter, multipath, and
 * Fresnel zone obstruction experienced by low-mounted antennas.
 *
 * Penalty formula: penalty_dB = 6 * log10(30 / actual_hb) * (1 + distance_km / 5)
 * Examples for 2m antenna:
 *   - At 1 km: ~8.5 dB extra
 *   - At 3 km: ~11.3 dB extra
 *   - At 5 km: ~14.1 dB extra
 */
function calculateLowHeightPathLoss(params: PathLossParams): PathLossResult {
  const { frequency_mhz, hb_m, hm_m, distance_km, environmentType } = params;

  // Calculate path loss using the model with clamped height
  let baseLoss: number;
  let model: 'okumura-hata' | 'cost231';
  let baseChecks: ConfidenceCheck[];

  if (frequency_mhz < FREQUENCY_MODEL_THRESHOLD) {
    const result = okumuraHataPathLoss({
      frequency_mhz,
      hb_m: HATA_MIN_HEIGHT_M,
      hm_m,
      distance_km,
      environmentType,
    });
    baseLoss = applyMorphologyCorrection(result.pathLoss_dB, frequency_mhz, environmentType);
    model = 'okumura-hata';
    baseChecks = result.confidenceChecks;
  } else {
    const result = cost231PathLoss({
      frequency_mhz,
      hb_m: HATA_MIN_HEIGHT_M,
      hm_m,
      distance_km,
      environmentType,
    });
    baseLoss = applyMorphologyCorrection(result.pathLoss_dB, frequency_mhz, environmentType);
    model = 'cost231';
    baseChecks = result.confidenceChecks;
  }

  // Distance-dependent low-height penalty
  // Clamp distance to Hata maximum (20 km) — penalty should not grow unboundedly
  const heightRatio = HATA_MIN_HEIGHT_M / Math.max(hb_m, 0.5);
  const distance_for_penalty = Math.min(distance_km, 20);
  const penalty_dB = 6 * Math.log10(heightRatio) * (1 + distance_for_penalty / 5);

  const confidenceChecks: ConfidenceCheck[] = [
    ...baseChecks,
    {
      parameter: 'hb',
      value: hb_m,
      valid_range: { min: 30, max: 200 },
      level: 'low',
      message: `Antenna height ${hb_m}m \u2014 below Hata range. Using clamped Hata (${HATA_MIN_HEIGHT_M}m) + ${penalty_dB.toFixed(1)} dB low-height penalty.`,
    },
  ];

  return {
    pathLoss_dB: baseLoss + penalty_dB,
    model,
    confidenceChecks,
  };
}
