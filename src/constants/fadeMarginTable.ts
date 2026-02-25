import type { ReliabilityLevel } from '../models/types.js';

// ============================================================
// Fade Margin Lookup Table
// ============================================================

/**
 * Maps reliability percentage to fade margin in dB.
 * Based on Log-Normal Shadowing with sigma ~ 8 dB.
 */
export const FADE_MARGIN_TABLE: Record<ReliabilityLevel, number> = {
  50: 0,
  75: 5,
  90: 8, // DEFAULT
  95: 12,
  99: 16,
};

/** Default reliability level */
export const DEFAULT_RELIABILITY: ReliabilityLevel = 90;

/** Default fade margin in dB */
export const DEFAULT_FADE_MARGIN = FADE_MARGIN_TABLE[DEFAULT_RELIABILITY]; // 8 dB

/** All available reliability levels, ordered */
export const RELIABILITY_LEVELS: ReliabilityLevel[] = [50, 75, 90, 95, 99];

/** Sigma multipliers for each reliability level */
export const SIGMA_MULTIPLIERS: Record<ReliabilityLevel, number> = {
  50: 0,
  75: 0.67,
  90: 1.28,
  95: 1.64,
  99: 2.33,
};

/** Typical log-normal shadowing standard deviation for urban environments */
export const TYPICAL_SIGMA_DB = 8;

/** Labels and icons for reliability levels */
export const RELIABILITY_LABELS: Record<
  ReliabilityLevel,
  { label: string; icon: string; description: string }
> = {
  50: { label: '50%', icon: '\u26A1', description: 'Quick check, initial planning' },
  75: { label: '75%', icon: '\uD83D\uDCCA', description: 'General planning' },
  90: { label: '90%', icon: '\u2705', description: 'Standard professional planning (default)' },
  95: { label: '95%', icon: '\uD83D\uDEE1\uFE0F', description: 'Security/military scenario' },
  99: { label: '99%', icon: '\uD83D\uDD12', description: 'Critical scenario — maximum conservatism' },
};
