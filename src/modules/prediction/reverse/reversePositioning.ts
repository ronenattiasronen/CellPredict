// ============================================================
// Reverse Positioning — System coverage from deployment positions
// ============================================================

import type {
  SystemProfile,
  GeoPoint,
  EnvironmentType,
  ReliabilityLevel,
  GridPointResult,
  Building,
} from '../../../models/types.js';
import { calculateRSS } from '../../propagation/rssCalculator.js';
import {
  calculateBuildingLoss,
  precomputeBuildingBBoxes,
  type BuildingBBox,
} from '../../propagation/buildingLoss.js';
import { calculateTerrainLoss } from '../../propagation/terrainLoss.js';
import { scoreConfidence } from '../../confidence/confidenceScorer.js';
import { haversineDistance, bearing } from '../../../utils/geoUtils.js';

/** Type alias for the elevation lookup function */
export type ElevationLookupFn = (lat: number, lng: number) => number | null;

export interface ReversePositioningParams {
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number; // target phone height, default 1.5
}

/**
 * Calculate system RSS at target from a single deployment position.
 *
 * @param buildingBBoxes - Optional pre-computed bounding boxes for spatial pre-filtering.
 *   Pass the result of precomputeBuildingBBoxes() to avoid recomputing per call.
 */
export function calculateReversePositioning(
  deploymentPoint: GeoPoint,
  targetPoint: GeoPoint,
  system: SystemProfile,
  params: ReversePositioningParams,
  buildings?: Building[],
  buildingBBoxes?: Map<string, BuildingBBox>,
  elevationLookup?: ElevationLookupFn,
): { rss_at_target_dbm: number; confidenceChecks: import('../../../models/types.js').ConfidenceCheck[]; buildingLoss_db: number; terrainLoss_db: number } {
  const dist = haversineDistance(
    deploymentPoint.lat, deploymentPoint.lng,
    targetPoint.lat, targetPoint.lng,
  );
  const bear = bearing(
    deploymentPoint.lat, deploymentPoint.lng,
    targetPoint.lat, targetPoint.lng,
  );

  // Calculate building loss if buildings are provided
  let buildingLoss_db = 0;
  if (buildings && buildings.length > 0) {
    const blResult = calculateBuildingLoss(
      deploymentPoint,
      system.antenna_height_m,
      targetPoint,
      params.hm_m,
      buildings,
      system.frequency_mhz,
      buildingBBoxes,
    );
    buildingLoss_db = blResult.totalLoss_db;
  }

  // Calculate terrain diffraction loss if elevation data is available
  let terrainLoss_db = 0;
  if (elevationLookup) {
    const tlResult = calculateTerrainLoss(
      deploymentPoint,
      system.antenna_height_m,
      targetPoint,
      params.hm_m,
      elevationLookup,
      system.frequency_mhz,
    );
    terrainLoss_db = tlResult.totalLoss_db;
  }

  // Compute effective height when elevation data is available.
  // For Module 2, the system is the transmitter at the deployment point.
  // If elevation lookup is available, use terrain-aware effective height.
  let effectiveHb = system.antenna_height_m;
  if (elevationLookup) {
    const txElevation = elevationLookup(deploymentPoint.lat, deploymentPoint.lng);
    const rxElevation = elevationLookup(targetPoint.lat, targetPoint.lng);
    if (txElevation != null && rxElevation != null) {
      const elevDiff = txElevation - rxElevation;
      effectiveHb = Math.max(elevDiff, 1);
    }
  }

  const rssResult = calculateRSS({
    tx_power_dbm: system.tx_power_dbm,
    antenna_gain_dbi: system.antenna_gain_dbi,
    frequency_mhz: system.frequency_mhz,
    hb_m: effectiveHb,
    hm_m: params.hm_m,
    distance_km: dist,
    environmentType: params.environmentType,
    reliabilityPercent: params.reliabilityPercent,
    additional_losses_db: system.additional_losses_db,
    bearingToPoint: bear,
    sectorAzimuth: system.azimuth_deg ?? 0,
    beamwidth: system.beamwidth_deg,
    building_loss_db: buildingLoss_db,
    terrain_loss_db: terrainLoss_db,
  });

  return {
    rss_at_target_dbm: rssResult.rss_dbm,
    confidenceChecks: rssResult.confidenceChecks,
    buildingLoss_db,
    terrainLoss_db,
  };
}

/**
 * Process a single grid point for reverse positioning sweep.
 * Extracted to share between sync and async sweep functions.
 */
function processReverseGridPoint(
  deploymentPoint: GeoPoint,
  targetPoint: GeoPoint,
  system: SystemProfile,
  params: ReversePositioningParams,
  buildings: Building[] | undefined,
  buildingBBoxes: Map<string, BuildingBBox> | undefined,
  elevationLookup?: ElevationLookupFn,
): GridPointResult {
  const result = calculateReversePositioning(
    deploymentPoint, targetPoint, system, params, buildings, buildingBBoxes, elevationLookup,
  );
  const summary = scoreConfidence(result.confidenceChecks);
  const confidenceNotes = result.confidenceChecks.map((c) => c.message);

  if (result.buildingLoss_db > 0) {
    confidenceNotes.push(
      `Path obstructed by buildings (${result.buildingLoss_db.toFixed(1)} dB loss)`,
    );
  }

  if (result.terrainLoss_db > 0) {
    confidenceNotes.push(
      `Path obstructed by terrain (${result.terrainLoss_db.toFixed(1)} dB diffraction loss)`,
    );
  }

  return {
    lat: deploymentPoint.lat,
    lng: deploymentPoint.lng,
    serving_cell_id: '',
    serving_sector_id: '',
    serving_cell_rss_dbm: 0,
    system_rss_dbm: result.rss_at_target_dbm,
    confidence: summary.overall,
    confidence_notes: confidenceNotes,
    neighboring_cells: [],
  };
}

/**
 * Sweep a grid of potential deployment positions.
 * For each position, calculate the system's RSS at the target point.
 */
export function reversePositioningSweep(
  grid: GeoPoint[],
  targetPoint: GeoPoint,
  system: SystemProfile,
  params: ReversePositioningParams,
  buildings?: Building[],
  elevationLookup?: ElevationLookupFn,
): GridPointResult[] {
  // Pre-compute building bounding boxes once for the entire sweep
  const bboxes = buildings && buildings.length > 0
    ? precomputeBuildingBBoxes(buildings)
    : undefined;

  return grid.map((deploymentPoint) =>
    processReverseGridPoint(deploymentPoint, targetPoint, system, params, buildings, bboxes, elevationLookup),
  );
}

/**
 * Async chunked version of reversePositioningSweep.
 * Processes grid points in batches, yielding between batches so the browser
 * UI stays responsive. Reports progress via onProgress callback.
 *
 * @param grid - Array of candidate deployment positions
 * @param targetPoint - Target to compute RSS toward
 * @param system - CSS system profile
 * @param params - Environment and reliability settings
 * @param buildings - Optional buildings for obstruction loss
 * @param onProgress - Callback with progress percentage (0-100)
 * @param chunkSize - Grid points per chunk (default 100)
 * @returns Promise resolving to array of GridPointResult
 */
export async function reversePositioningSweepAsync(
  grid: GeoPoint[],
  targetPoint: GeoPoint,
  system: SystemProfile,
  params: ReversePositioningParams,
  buildings?: Building[],
  onProgress?: (percent: number) => void,
  chunkSize: number = 100,
  elevationLookup?: ElevationLookupFn,
): Promise<GridPointResult[]> {
  // Pre-compute building bounding boxes once for the entire sweep
  const bboxes = buildings && buildings.length > 0
    ? precomputeBuildingBBoxes(buildings)
    : undefined;

  const results: GridPointResult[] = [];
  const total = grid.length;

  for (let i = 0; i < total; i += chunkSize) {
    const end = Math.min(i + chunkSize, total);

    // Process this chunk synchronously
    for (let j = i; j < end; j++) {
      results.push(
        processReverseGridPoint(grid[j], targetPoint, system, params, buildings, bboxes, elevationLookup),
      );
    }

    // Report progress
    const percent = Math.round((end / total) * 100);
    onProgress?.(percent);

    // Yield to browser event loop between chunks
    if (end < total) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  return results;
}
