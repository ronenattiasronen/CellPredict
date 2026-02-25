// ============================================================
// Unified Path Loss Engine
// ============================================================
// Auto-selects the appropriate model based on frequency and parameters.
// Falls back to FSPL when parameters exceed Hata/COST-231 valid ranges.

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

/**
 * Calculate path loss using the best available model.
 *
 * Model selection logic:
 * 1. If hb < 10m OR distance < 200m → FSPL + urban margin (fallback)
 * 2. If f < 1500 MHz → Okumura-Hata
 * 3. If f >= 1500 MHz → COST-231 Hata
 *
 * After model calculation, applies morphology correction for suburban/rural.
 */
export function calculatePathLoss(params: PathLossParams): PathLossResult {
  const { frequency_mhz, hb_m, hm_m, distance_km, environmentType } = params;

  // Check if we need to fall back to FSPL
  const needsFsplFallback =
    hb_m < FSPL_FALLBACK_THRESHOLDS.criticalHeight_m ||
    distance_km < FSPL_FALLBACK_THRESHOLDS.criticalDistance_km;

  if (needsFsplFallback) {
    const distance_m = distance_km * 1000;
    const pathLoss_dB = fsplWithMargin(distance_m, frequency_mhz, environmentType);
    const confidenceChecks: ConfidenceCheck[] = [];

    if (hb_m < FSPL_FALLBACK_THRESHOLDS.criticalHeight_m) {
      confidenceChecks.push({
        parameter: 'hb',
        value: hb_m,
        valid_range: { min: 30, max: 200 },
        level: 'low',
        message: `Antenna height ${hb_m}m \u2014 below Hata range (30-200m). Using FSPL + urban margin.`,
      });
    }

    if (distance_km < FSPL_FALLBACK_THRESHOLDS.criticalDistance_km) {
      confidenceChecks.push({
        parameter: 'd',
        value: distance_km,
        valid_range: { min: 1, max: 20 },
        level: 'low',
        message: `Distance ${(distance_km * 1000).toFixed(0)}m \u2014 below Hata minimum (1km). Using FSPL.`,
      });
    }

    return { pathLoss_dB, model: 'fspl', confidenceChecks };
  }

  // Select model by frequency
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
