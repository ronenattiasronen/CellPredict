// ============================================================
// Mobile Antenna Height Correction a(hm)
// ============================================================

import type { EnvironmentType } from '../../models/types.js';
import { log10 } from '../../utils/mathUtils.js';

/**
 * Calculate the mobile antenna height correction factor a(hm).
 *
 * Dense Urban (f > 200 MHz):
 *   a(hm) = 3.2 * [log10(11.75 * hm)]^2 - 4.97
 *
 * Urban / Suburban / Rural:
 *   a(hm) = [1.1 * log10(f) - 0.7] * hm - [1.56 * log10(f) - 0.8]
 *
 * @param frequency - Frequency in MHz
 * @param hm - Mobile antenna height in meters
 * @param environmentType - Environment classification
 * @returns Correction factor in dB
 */
export function calculateAhm(
  frequency: number,
  hm: number,
  environmentType: EnvironmentType,
): number {
  if (environmentType === 'dense_urban' && frequency > 200) {
    // Large city formula
    const logTerm = log10(11.75 * hm);
    return 3.2 * logTerm * logTerm - 4.97;
  }

  // Small/medium city formula (urban, suburban, rural)
  const logF = log10(frequency);
  return (1.1 * logF - 0.7) * hm - (1.56 * logF - 0.8);
}
