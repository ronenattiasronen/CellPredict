// ============================================================
// Morphology Correction
// ============================================================

import type { EnvironmentType } from '../../models/types.js';
import { log10 } from '../../utils/mathUtils.js';

/**
 * Apply morphology correction to path loss calculated for urban environment.
 *
 * Dense Urban / Urban: No correction (return as-is)
 * Suburban: PL = PL_urban - 2*(log10(f/28))^2 - 5.4
 * Rural:   PL = PL_urban - 4.78*(log10(f))^2 + 18.33*log10(f) - 40.94
 *
 * @param pathLoss_urban - Path loss calculated assuming urban environment (dB)
 * @param frequency - Frequency in MHz
 * @param environmentType - Target environment type
 * @returns Corrected path loss in dB
 */
export function applyMorphologyCorrection(
  pathLoss_urban: number,
  frequency: number,
  environmentType: EnvironmentType,
): number {
  switch (environmentType) {
    case 'dense_urban':
    case 'urban':
      return pathLoss_urban;

    case 'suburban': {
      const logRatio = log10(frequency / 28);
      return pathLoss_urban - 2 * logRatio * logRatio - 5.4;
    }

    case 'rural': {
      const logF = log10(frequency);
      return pathLoss_urban - 4.78 * logF * logF + 18.33 * logF - 40.94;
    }

    default:
      return pathLoss_urban;
  }
}
