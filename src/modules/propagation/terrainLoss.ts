// ============================================================
// Terrain Diffraction Loss Calculator (ITU-R P.526)
// ============================================================
// Calculates RF signal attenuation caused by terrain obstructing
// the line-of-sight path between transmitter and receiver.
//
// Uses elevation profile sampling and the ITU-R P.526
// single knife-edge diffraction model.
//
// Performance: Uses a pre-built elevation lookup function for O(1)
// interpolation per sample point. Pre-build via buildElevationLookup()
// once per analysis run.

import type { GeoPoint, TerrainLossResult } from '../../models/types.js';

/** Speed of light (m/s) for wavelength calculation */
const C_LIGHT = 3e8;

/** Maximum terrain diffraction loss (dB). Standard practice caps at 30-40 dB. */
const MAX_TERRAIN_LOSS_DB = 35;

/** Default sample spacing along the TX-RX profile (meters) */
const DEFAULT_PROFILE_SPACING_M = 50;

/**
 * Minimum distance from TX or RX for a profile point to be considered.
 * Points too close to the endpoints have unreliable Fresnel zone calculations
 * because the zone is very narrow and small clearances produce noisy nu values.
 */
const MIN_ENDPOINT_DIST_M = 100;

/** Type alias for the elevation lookup function */
type ElevationLookup = (lat: number, lng: number) => number | null;

/** A single point along the elevation profile between TX and RX */
export interface ProfileSample {
  distance_m: number;
  elevation_m: number;
  lat: number;
  lng: number;
}

// --- Helpers ---

/** Approximate distance in meters between two lat/lng points (Haversine) */
function haversineDistance(p1: GeoPoint, p2: GeoPoint): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// --- Core Functions ---

/**
 * Sample an elevation profile along a straight line from TX to RX.
 *
 * @param txPoint — Transmitter location
 * @param rxPoint — Receiver location
 * @param elevationLookup — Pre-built O(1) lookup function
 * @param spacing_m — Sample spacing in meters (default 50m)
 * @returns Array of profile samples along the path, including endpoints
 */
export function sampleElevationProfile(
  txPoint: GeoPoint,
  rxPoint: GeoPoint,
  elevationLookup: ElevationLookup,
  spacing_m: number = DEFAULT_PROFILE_SPACING_M,
): ProfileSample[] {
  const totalDist = haversineDistance(txPoint, rxPoint);
  if (totalDist < 1) return []; // Points are essentially the same location

  const numSamples = Math.max(2, Math.floor(totalDist / spacing_m) + 1);
  const samples: ProfileSample[] = [];

  for (let i = 0; i < numSamples; i++) {
    const fraction = i / (numSamples - 1);
    const lat = txPoint.lat + fraction * (rxPoint.lat - txPoint.lat);
    const lng = txPoint.lng + fraction * (rxPoint.lng - txPoint.lng);
    const elevation = elevationLookup(lat, lng);

    samples.push({
      distance_m: fraction * totalDist,
      elevation_m: elevation ?? 0, // Fall back to sea level if no data
      lat,
      lng,
    });
  }

  return samples;
}

/**
 * Calculate the LoS (Line-of-Sight) height at a given distance along the path.
 * txHeight and rxHeight are absolute heights (ground elevation + antenna height).
 * Simple linear interpolation between TX and RX absolute heights.
 */
export function losHeightAtDistance(
  txAbsoluteHeight_m: number,
  rxAbsoluteHeight_m: number,
  totalDist_m: number,
  dist_m: number,
): number {
  if (totalDist_m <= 0) return txAbsoluteHeight_m;
  const fraction = dist_m / totalDist_m;
  return txAbsoluteHeight_m + fraction * (rxAbsoluteHeight_m - txAbsoluteHeight_m);
}

/**
 * Calculate the Fresnel parameter nu for a single obstruction point.
 *
 * nu = h * sqrt(2 * (d1 + d2) / (lambda * d1 * d2))
 *
 * where:
 *   h = height of obstruction above the LoS line (meters)
 *   d1 = distance from TX to obstruction (meters)
 *   d2 = distance from obstruction to RX (meters)
 *   lambda = wavelength (meters)
 *
 * Positive nu means obstruction is ABOVE the LoS line.
 * Negative nu means obstruction is BELOW the LoS line (clearance).
 */
export function calculateFresnelNu(
  h_m: number,
  d1_m: number,
  d2_m: number,
  frequency_mhz: number,
): number {
  if (d1_m <= 0 || d2_m <= 0 || frequency_mhz <= 0) return 0;

  const lambda = C_LIGHT / (frequency_mhz * 1e6); // wavelength in meters
  const nu = h_m * Math.sqrt((2 * (d1_m + d2_m)) / (lambda * d1_m * d2_m));
  return nu;
}

/**
 * Calculate single knife-edge diffraction loss from the Fresnel parameter.
 *
 * ITU-R P.526 approximation:
 * J(nu) = 6.9 + 20 * log10(sqrt((nu - 0.1)^2 + 1) + nu - 0.1)
 *
 * Valid for nu > -0.7 (obstructions and mild clearance).
 * Returns 0 for nu <= -0.7 (adequate Fresnel clearance — no diffraction loss).
 */
export function knifeEdgeLoss(nu: number): number {
  if (nu <= -0.7) return 0;
  const term = nu - 0.1;
  const loss = 6.9 + 20 * Math.log10(Math.sqrt(term * term + 1) + term);
  return Math.max(0, loss);
}

/**
 * Calculate terrain diffraction loss along a TX→RX path.
 *
 * Algorithm (single dominant knife-edge model):
 * 1. Sample the elevation profile at regular intervals
 * 2. For each sample, compute height above LoS line
 * 3. Compute Fresnel parameter nu for each obstruction
 * 4. Find the dominant obstruction (maximum nu)
 * 5. Apply knife-edge diffraction formula for the dominant obstruction
 * 6. Cap at MAX_TERRAIN_LOSS_DB
 *
 * @param txPoint — Transmitter location
 * @param txHeight_m — Transmitter antenna height above ground level (meters)
 * @param rxPoint — Receiver location
 * @param rxHeight_m — Receiver antenna height above ground level (meters)
 * @param elevationLookup — Pre-built O(1) lookup from buildElevationLookup()
 * @param frequency_mhz — Operating frequency (default 900 MHz)
 * @returns TerrainLossResult with total loss and obstruction details
 */
export function calculateTerrainLoss(
  txPoint: GeoPoint,
  txHeight_m: number,
  rxPoint: GeoPoint,
  rxHeight_m: number,
  elevationLookup: ElevationLookup,
  frequency_mhz: number = 900,
): TerrainLossResult {
  // Default result: no terrain loss
  const noLoss: TerrainLossResult = {
    totalLoss_db: 0,
    obstructionCount: 0,
    isLoS: true,
    dominantNu: 0,
    dominantObstructionHeight_m: 0,
    dominantObstructionDist_m: 0,
  };

  // Sample the elevation profile
  const profile = sampleElevationProfile(txPoint, rxPoint, elevationLookup);
  if (profile.length < 3) return noLoss; // Too few samples (very short path)

  // Get absolute heights at TX and RX (ground elevation + antenna height)
  const txGroundElev = profile[0].elevation_m;
  const rxGroundElev = profile[profile.length - 1].elevation_m;
  const txAbsolute = txGroundElev + txHeight_m;
  const rxAbsolute = rxGroundElev + rxHeight_m;
  const totalDist = profile[profile.length - 1].distance_m;

  if (totalDist <= 0) return noLoss;

  // Find the dominant obstruction along the profile
  let maxNu = -Infinity;
  let dominantHeight = 0;
  let dominantDist = 0;
  let obstructionCount = 0;

  // Skip first and last samples (TX and RX themselves)
  for (let i = 1; i < profile.length - 1; i++) {
    const sample = profile[i];
    const d1 = sample.distance_m;
    const d2 = totalDist - d1;

    if (d1 < MIN_ENDPOINT_DIST_M || d2 < MIN_ENDPOINT_DIST_M) continue;

    // Height of LoS line at this distance
    const losHeight = losHeightAtDistance(txAbsolute, rxAbsolute, totalDist, d1);

    // Height of terrain above LoS line (positive = obstruction)
    const h = sample.elevation_m - losHeight;

    // Calculate Fresnel parameter
    const nu = calculateFresnelNu(h, d1, d2, frequency_mhz);

    if (h > 0) {
      obstructionCount++;
    }

    if (nu > maxNu) {
      maxNu = nu;
      dominantHeight = h;
      dominantDist = d1;
    }
  }

  // Only apply terrain loss when terrain actually penetrates the LoS line.
  // nu > 0 means terrain is above the LoS line (obstruction).
  // nu < 0 means terrain is below the LoS line (clearance).
  // We use a small negative threshold (-0.1) to catch grazing cases where
  // terrain is very close to the LoS line but technically just below it.
  if (maxNu <= -0.1) {
    return noLoss;
  }

  // Calculate diffraction loss from the dominant obstruction
  const loss = Math.min(knifeEdgeLoss(maxNu), MAX_TERRAIN_LOSS_DB);

  return {
    totalLoss_db: loss,
    obstructionCount,
    isLoS: obstructionCount === 0,
    dominantNu: maxNu,
    dominantObstructionHeight_m: dominantHeight,
    dominantObstructionDist_m: dominantDist,
  };
}
