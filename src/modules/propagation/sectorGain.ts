// ============================================================
// Sector Gain Factor
// ============================================================

import { angleDifference } from '../../utils/mathUtils.js';

/** Maximum attenuation from sector pattern (dB) */
const MAX_SECTOR_ATTENUATION = -30;

/**
 * Calculate the sector gain factor based on the angular offset
 * from the sector's main beam.
 *
 * Within main lobe (offset <= beamwidth/2): 0 dB (no attenuation)
 * Outside: -12 * (offset / (beamwidth/2))^2, capped at -30 dB
 *
 * @param bearingToPoint - Bearing from cell to point (degrees)
 * @param sectorAzimuth - Sector azimuth direction (degrees)
 * @param beamwidth - Horizontal beamwidth (degrees)
 * @returns Gain factor in dB (0 to -30)
 */
export function sectorGainFactor(
  bearingToPoint: number,
  sectorAzimuth: number,
  beamwidth: number,
): number {
  const offset = angleDifference(bearingToPoint, sectorAzimuth);
  const halfBeam = beamwidth / 2;

  if (offset <= halfBeam) {
    return 0; // within main lobe
  }

  const ratio = offset / halfBeam;
  const attenuation = -12 * ratio * ratio;

  return Math.max(attenuation, MAX_SECTOR_ATTENUATION);
}
