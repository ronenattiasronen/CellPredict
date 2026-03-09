// ============================================================
// Building Obstruction Loss Calculator
// ============================================================
// Calculates RF signal attenuation caused by buildings blocking
// the line-of-sight path between transmitter and receiver.
//
// Uses Turf.js for ray-polygon intersection and simplified
// knife-edge diffraction model (ITU-R P.526) for loss estimation.
//
// Performance: Uses bounding-box spatial pre-filter to skip buildings
// far from the ray path. Pre-compute bboxes once per analysis run
// via precomputeBuildingBBoxes() for best performance.

import type {
  GeoPoint,
  Building,
  BuildingMaterial,
  BuildingLossResult,
} from '../../models/types.js';
import * as turf from '@turf/turf';

// Per-building material attenuation (dB)
// Based on ITU-R P.2109 and RF engineering practice
const MATERIAL_LOSS_DB: Record<BuildingMaterial, number> = {
  concrete: 18,
  glass: 10,
  wood: 6,
  mixed: 12,
};

// Additional loss per floor above LoS clearance height
const LOSS_PER_EXCESS_FLOOR_DB = 3;

// Maximum total building loss (dB).
// After 3-4 concrete walls the signal is below noise floor (~-110 dBm).
// Standard RF practice (ITU-R, 3GPP) caps total building penetration at 40-60 dB.
const MAX_TOTAL_BUILDING_LOSS_DB = 60;

// Speed of light (m/s) for wavelength calculation
const C_LIGHT = 3e8;

// Bounding-box padding in degrees (~22m) to account for building widths near ray edge
const RAY_BBOX_PADDING = 0.0002;

// --- Bounding-Box Types & Helpers (spatial pre-filtering) ---

/** Axis-aligned bounding box for a building polygon */
export interface BuildingBBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/** Compute the axis-aligned bounding box for a building polygon. */
export function computeBuildingBBox(polygon: number[][]): BuildingBBox {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lng, lat] of polygon) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return { minLat, maxLat, minLng, maxLng };
}

/** Check if two axis-aligned bounding boxes overlap. */
export function bboxOverlap(a: BuildingBBox, b: BuildingBBox): boolean {
  return (
    a.minLat <= b.maxLat &&
    a.maxLat >= b.minLat &&
    a.minLng <= b.maxLng &&
    a.maxLng >= b.minLng
  );
}

/**
 * Pre-compute bounding boxes for an array of buildings.
 * Call once before a grid sweep; pass the result to calculateBuildingLoss()
 * for each grid point to avoid recomputing bboxes per-point.
 */
export function precomputeBuildingBBoxes(
  buildings: Building[],
): Map<string, BuildingBBox> {
  const map = new Map<string, BuildingBBox>();
  for (const b of buildings) {
    if (b.polygon.length >= 4) {
      map.set(b.id, computeBuildingBBox(b.polygon));
    }
  }
  return map;
}

// --- Core Calculation Helpers ---

/**
 * Calculate the line-of-sight height at a given distance along the tx→rx path.
 * Assumes flat earth (valid for distances < ~50km).
 */
function losHeightAtDistance(
  txHeight_m: number,
  rxHeight_m: number,
  totalDist_m: number,
  dist_m: number,
): number {
  if (totalDist_m <= 0) return txHeight_m;
  const fraction = dist_m / totalDist_m;
  return txHeight_m + (rxHeight_m - txHeight_m) * fraction;
}

/**
 * Calculate the center point of a polygon (simple centroid).
 */
function polygonCenter(coords: number[][]): GeoPoint {
  let latSum = 0;
  let lngSum = 0;
  // Exclude last point if it closes the ring
  const n =
    coords.length > 0 &&
    coords[0][0] === coords[coords.length - 1][0] &&
    coords[0][1] === coords[coords.length - 1][1]
      ? coords.length - 1
      : coords.length;

  for (let i = 0; i < n; i++) {
    lngSum += coords[i][0];
    latSum += coords[i][1];
  }
  return { lat: latSum / n, lng: lngSum / n };
}

/**
 * Calculate Fresnel zone radius at a point along the path.
 * R1 = sqrt(λ * d1 * d2 / (d1 + d2))
 * where d1, d2 are distances from the point to tx and rx
 */
function fresnelRadius(
  frequency_mhz: number,
  d1_m: number,
  d2_m: number,
): number {
  const wavelength = C_LIGHT / (frequency_mhz * 1e6);
  const totalDist = d1_m + d2_m;
  if (totalDist <= 0) return 0;
  return Math.sqrt((wavelength * d1_m * d2_m) / totalDist);
}

// --- Main Function ---

/**
 * Calculate building obstruction loss along a line-of-sight path.
 *
 * For each building intersecting the tx→rx ray:
 * 1. Spatial pre-filter: skip buildings whose bbox doesn't overlap the ray's bbox
 * 2. Checks if building height exceeds LoS clearance height
 * 3. Applies material-based attenuation
 * 4. Adds extra loss for height excess above Fresnel zone
 *
 * @param txPoint - Transmitter location
 * @param txHeight_m - Transmitter antenna height (meters AGL)
 * @param rxPoint - Receiver location
 * @param rxHeight_m - Receiver antenna height (meters AGL)
 * @param buildings - Array of buildings to check
 * @param frequency_mhz - Operating frequency (for Fresnel zone calculation)
 * @param buildingBBoxes - Optional pre-computed bounding boxes (from precomputeBuildingBBoxes)
 * @returns BuildingLossResult with total loss and per-building breakdown
 */
export function calculateBuildingLoss(
  txPoint: GeoPoint,
  txHeight_m: number,
  rxPoint: GeoPoint,
  rxHeight_m: number,
  buildings: Building[],
  frequency_mhz: number = 900,
  buildingBBoxes?: Map<string, BuildingBBox>,
): BuildingLossResult {
  if (buildings.length === 0) {
    return { totalLoss_db: 0, buildingsIntersected: 0, isLoS: true, details: [] };
  }

  // Create line-of-sight ray
  const ray = turf.lineString([
    [txPoint.lng, txPoint.lat],
    [rxPoint.lng, rxPoint.lat],
  ]);

  const totalDist_m = turf.distance(
    turf.point([txPoint.lng, txPoint.lat]),
    turf.point([rxPoint.lng, rxPoint.lat]),
    { units: 'meters' },
  );

  // Compute ray bounding box for spatial pre-filter
  const rayBBox: BuildingBBox = {
    minLat: Math.min(txPoint.lat, rxPoint.lat) - RAY_BBOX_PADDING,
    maxLat: Math.max(txPoint.lat, rxPoint.lat) + RAY_BBOX_PADDING,
    minLng: Math.min(txPoint.lng, rxPoint.lng) - RAY_BBOX_PADDING,
    maxLng: Math.max(txPoint.lng, rxPoint.lng) + RAY_BBOX_PADDING,
  };

  const details: BuildingLossResult['details'] = [];
  let accumulatedLoss = 0;

  for (const building of buildings) {
    // Early termination: if accumulated loss already exceeds cap, skip remaining
    if (accumulatedLoss >= MAX_TOTAL_BUILDING_LOSS_DB) break;

    // Ensure polygon ring is valid (at least 4 points for closed ring)
    if (building.polygon.length < 4) continue;

    // Spatial pre-filter: skip buildings whose bbox doesn't overlap the ray's bbox
    const bldBBox =
      buildingBBoxes?.get(building.id) ?? computeBuildingBBox(building.polygon);
    if (!bboxOverlap(rayBBox, bldBBox)) continue;

    let buildingPoly: ReturnType<typeof turf.polygon>;
    try {
      buildingPoly = turf.polygon([building.polygon]);
    } catch {
      // Invalid polygon — skip
      continue;
    }

    // Check intersection of ray with building polygon
    const intersections = turf.lineIntersect(ray, buildingPoly);
    if (intersections.features.length === 0) continue;

    // Building center for distance calculation
    const center = polygonCenter(building.polygon);
    const distToBuilding_m = turf.distance(
      turf.point([txPoint.lng, txPoint.lat]),
      turf.point([center.lng, center.lat]),
      { units: 'meters' },
    );

    // LoS height at building location
    const losHeight = losHeightAtDistance(
      txHeight_m,
      rxHeight_m,
      totalDist_m,
      distToBuilding_m,
    );

    // Fresnel zone radius at building location
    const d2_m = Math.max(totalDist_m - distToBuilding_m, 1);
    const fresnel1 = fresnelRadius(
      frequency_mhz,
      Math.max(distToBuilding_m, 1),
      d2_m,
    );

    // Clearance required: LoS height + first Fresnel zone radius
    const clearanceRequired = losHeight - fresnel1;

    // If building is below clearance, it doesn't obstruct
    if (building.height_m <= clearanceRequired) continue;

    // Base material loss
    let loss_db = MATERIAL_LOSS_DB[building.material];

    // Additional loss for height excess (floors above LoS)
    const heightExcess = building.height_m - losHeight;
    if (heightExcess > 0) {
      const excessFloors = Math.ceil(heightExcess / 3);
      loss_db += excessFloors * LOSS_PER_EXCESS_FLOOR_DB;
    }

    details.push({
      buildingId: building.id,
      loss_db,
      height_m: building.height_m,
    });
    accumulatedLoss += loss_db;
  }

  // Cap total building loss at realistic maximum
  const totalLoss_db = Math.min(accumulatedLoss, MAX_TOTAL_BUILDING_LOSS_DB);

  return {
    totalLoss_db,
    buildingsIntersected: details.length,
    isLoS: details.length === 0,
    details,
  };
}
