import type { ConfidenceLevel } from '../models/types.js';

// ============================================================
// Confidence Engine Rules
// ============================================================

export interface ValidityRule {
  parameter: string;
  label: string;
  validRange: { min: number; max: number };
  /** Thresholds for warning levels outside valid range */
  warningThresholds: {
    /** Values below this → red (critical) */
    criticalLow?: number;
    /** Values above this → red (critical) */
    criticalHigh?: number;
  };
  /** Template for warning messages. {value} and {range} will be replaced. */
  messageTemplate: string;
}

export const VALIDITY_RULES: ValidityRule[] = [
  {
    parameter: 'hb',
    label: 'Base station antenna height',
    validRange: { min: 30, max: 200 },
    warningThresholds: { criticalLow: 10 },
    messageTemplate:
      '{label} {value}m — {status} Hata range ({min}-{max}m)',
  },
  {
    parameter: 'hm',
    label: 'Mobile/receiver height',
    validRange: { min: 1, max: 10 },
    warningThresholds: {},
    messageTemplate:
      '{label} {value}m — {status} valid range ({min}-{max}m)',
  },
  {
    parameter: 'd',
    label: 'Distance',
    validRange: { min: 1, max: 20 },
    warningThresholds: { criticalLow: 0.2 },
    messageTemplate:
      '{label} {value}km — {status} Hata range ({min}-{max}km)',
  },
  {
    parameter: 'f',
    label: 'Frequency',
    validRange: { min: 150, max: 2000 },
    warningThresholds: { criticalHigh: 3000 },
    messageTemplate:
      '{label} {value}MHz — {status} model range ({min}-{max}MHz)',
  },
];

/** Confidence level display configuration */
export const CONFIDENCE_DISPLAY: Record<
  ConfidenceLevel,
  { icon: string; color: string; label: string; description: string }
> = {
  high: {
    icon: '\uD83D\uDFE2',
    color: '#22C55E',
    label: 'High Confidence',
    description: 'All parameters within model range',
  },
  medium: {
    icon: '\uD83D\uDFE1',
    color: '#F59E0B',
    label: 'Medium Confidence',
    description: 'Some parameters at edge of model range. Field verification recommended.',
  },
  low: {
    icon: '\uD83D\uDD34',
    color: '#EF4444',
    label: 'Low Confidence',
    description: 'Parameters outside model range. Results for initial assessment only.',
  },
};
