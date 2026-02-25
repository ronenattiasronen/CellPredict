// ============================================================
// COST-231 Hata Propagation Model (1500-2000 MHz)
// ============================================================

import type { EnvironmentType, ConfidenceCheck, ConfidenceLevel } from '../../models/types.js';
import { log10 } from '../../utils/mathUtils.js';
import { calculateAhm } from './antennaCorrection.js';
import { COST231_VALID_RANGES, COST231_CM } from '../../constants/propagationConstants.js';

export interface Cost231Params {
  frequency_mhz: number;
  hb_m: number;
  hm_m: number;
  distance_km: number;
  environmentType: EnvironmentType;
}

export interface Cost231Result {
  pathLoss_dB: number;
  confidenceChecks: ConfidenceCheck[];
}

/**
 * Calculate path loss using the COST-231 Hata model.
 *
 * PL(dB) = 46.3 + 33.9*log10(f) - 13.82*log10(hb) - a(hm)
 *          + [44.9 - 6.55*log10(hb)]*log10(d) + C_m
 *
 * C_m = 3.0 dB for dense_urban/urban, 0 dB for suburban/rural
 */
export function cost231PathLoss(params: Cost231Params): Cost231Result {
  const { frequency_mhz: f, hb_m: hb, hm_m: hm, distance_km: d, environmentType } = params;

  const confidenceChecks: ConfidenceCheck[] = [];

  checkParam(confidenceChecks, 'hb', 'Base station height', hb, COST231_VALID_RANGES.baseHeight, 'm', 10);
  checkParam(confidenceChecks, 'hm', 'Mobile height', hm, COST231_VALID_RANGES.mobileHeight, 'm');
  checkParam(confidenceChecks, 'd', 'Distance', d, COST231_VALID_RANGES.distance, 'km', 0.2);
  checkParam(confidenceChecks, 'f', 'Frequency', f, COST231_VALID_RANGES.frequency, 'MHz');

  const dClamped = Math.max(d, 0.001);

  const ahm = calculateAhm(f, hm, environmentType);
  const logF = log10(f);
  const logHb = log10(Math.max(hb, 1));
  const logD = log10(dClamped);
  const cm = COST231_CM[environmentType] ?? 0;

  const pathLoss_dB =
    46.3 +
    33.9 * logF -
    13.82 * logHb -
    ahm +
    (44.9 - 6.55 * logHb) * logD +
    cm;

  return { pathLoss_dB, confidenceChecks };
}

function checkParam(
  checks: ConfidenceCheck[],
  parameter: string,
  label: string,
  value: number,
  range: { min: number; max: number },
  unit: string,
  criticalLow?: number,
): void {
  if (value >= range.min && value <= range.max) return;

  let level: ConfidenceLevel = 'medium';
  let status = 'outside';

  if (criticalLow !== undefined && value < criticalLow) {
    level = 'low';
    status = 'well below';
  } else if (value < range.min) {
    status = 'below';
  } else {
    status = 'above';
  }

  checks.push({
    parameter,
    value,
    valid_range: range,
    level,
    message: `${label} ${value}${unit} \u2014 ${status} COST-231 range (${range.min}-${range.max}${unit})`,
  });
}
