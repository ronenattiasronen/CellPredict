// ============================================================
// Okumura-Hata Propagation Model (150-1500 MHz)
// ============================================================

import type { EnvironmentType, ConfidenceCheck, ConfidenceLevel } from '../../models/types.js';
import { log10 } from '../../utils/mathUtils.js';
import { calculateAhm } from './antennaCorrection.js';
import { HATA_VALID_RANGES } from '../../constants/propagationConstants.js';

export interface OkumuraHataParams {
  frequency_mhz: number;
  hb_m: number; // base station height
  hm_m: number; // mobile height (default 1.5)
  distance_km: number;
  environmentType: EnvironmentType;
}

export interface OkumuraHataResult {
  pathLoss_dB: number;
  confidenceChecks: ConfidenceCheck[];
}

/**
 * Calculate path loss using the Okumura-Hata model.
 *
 * PL(dB) = 69.55 + 26.16*log10(f) - 13.82*log10(hb) - a(hm)
 *          + [44.9 - 6.55*log10(hb)]*log10(d)
 *
 * Valid for: f: 150-1500 MHz, hb: 30-200m, hm: 1-10m, d: 1-20km
 */
export function okumuraHataPathLoss(params: OkumuraHataParams): OkumuraHataResult {
  const { frequency_mhz: f, hb_m: hb, hm_m: hm, distance_km: d, environmentType } = params;

  const confidenceChecks: ConfidenceCheck[] = [];

  // Validate parameters and generate confidence checks
  checkParam(confidenceChecks, 'hb', 'Base station height', hb, HATA_VALID_RANGES.baseHeight, 'm', 10);
  checkParam(confidenceChecks, 'hm', 'Mobile height', hm, HATA_VALID_RANGES.mobileHeight, 'm');
  checkParam(confidenceChecks, 'd', 'Distance', d, HATA_VALID_RANGES.distance, 'km', 0.2);
  checkParam(confidenceChecks, 'f', 'Frequency', f, HATA_VALID_RANGES.frequency, 'MHz');

  // Clamp distance to minimum to avoid log10(0)
  const dClamped = Math.max(d, 0.001);

  const ahm = calculateAhm(f, hm, environmentType);
  const logF = log10(f);
  const logHb = log10(Math.max(hb, 1)); // avoid log(0)
  const logD = log10(dClamped);

  const pathLoss_dB =
    69.55 +
    26.16 * logF -
    13.82 * logHb -
    ahm +
    (44.9 - 6.55 * logHb) * logD;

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
    message: `${label} ${value}${unit} \u2014 ${status} Hata range (${range.min}-${range.max}${unit})`,
  });
}
