// ============================================================
// Validity Checker — Per-parameter confidence checks
// ============================================================

import type { ConfidenceCheck, ConfidenceLevel } from '../../models/types.js';

export interface ValidityParams {
  hb_m: number;
  hm_m: number;
  distance_km: number;
  frequency_mhz: number;
}

/**
 * Check all propagation parameters against valid ranges.
 * Returns a list of confidence checks for any out-of-range parameters.
 * Parameters within range produce no checks (empty array = all good).
 */
export function checkValidity(params: ValidityParams): ConfidenceCheck[] {
  const checks: ConfidenceCheck[] = [];

  // Base station height
  checkRange(checks, {
    parameter: 'hb',
    label: 'Base station height',
    value: params.hb_m,
    unit: 'm',
    validRange: { min: 30, max: 200 },
    criticalLow: 10,
  });

  // Mobile height
  checkRange(checks, {
    parameter: 'hm',
    label: 'Mobile/receiver height',
    value: params.hm_m,
    unit: 'm',
    validRange: { min: 1, max: 10 },
  });

  // Distance
  checkRange(checks, {
    parameter: 'd',
    label: 'Distance',
    value: params.distance_km,
    unit: 'km',
    validRange: { min: 1, max: 20 },
    criticalLow: 0.2,
  });

  // Frequency
  checkRange(checks, {
    parameter: 'f',
    label: 'Frequency',
    value: params.frequency_mhz,
    unit: 'MHz',
    validRange: { min: 150, max: 2000 },
    criticalHigh: 3000,
  });

  return checks;
}

interface RangeCheckParams {
  parameter: string;
  label: string;
  value: number;
  unit: string;
  validRange: { min: number; max: number };
  criticalLow?: number;
  criticalHigh?: number;
}

function checkRange(checks: ConfidenceCheck[], params: RangeCheckParams): void {
  const { parameter, label, value, unit, validRange, criticalLow, criticalHigh } = params;

  if (value >= validRange.min && value <= validRange.max) return;

  let level: ConfidenceLevel;
  let status: string;

  if (criticalLow !== undefined && value < criticalLow) {
    level = 'low';
    status = 'well below';
  } else if (criticalHigh !== undefined && value > criticalHigh) {
    level = 'low';
    status = 'well above';
  } else if (value < validRange.min) {
    level = 'medium';
    status = 'below';
  } else {
    level = 'medium';
    status = 'above';
  }

  checks.push({
    parameter,
    value,
    valid_range: validRange,
    level,
    message: `${label} ${value}${unit} \u2014 ${status} model range (${validRange.min}-${validRange.max}${unit})`,
  });
}
