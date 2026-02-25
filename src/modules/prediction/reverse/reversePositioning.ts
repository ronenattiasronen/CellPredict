// ============================================================
// Reverse Positioning — System coverage from deployment positions
// ============================================================

import type {
  SystemProfile,
  GeoPoint,
  EnvironmentType,
  ReliabilityLevel,
  GridPointResult,
} from '../../../models/types.js';
import { calculateRSS } from '../../propagation/rssCalculator.js';
import { scoreConfidence } from '../../confidence/confidenceScorer.js';
import { haversineDistance, bearing } from '../../../utils/geoUtils.js';

export interface ReversePositioningParams {
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number; // target phone height, default 1.5
}

/**
 * Calculate system RSS at target from a single deployment position.
 */
export function calculateReversePositioning(
  deploymentPoint: GeoPoint,
  targetPoint: GeoPoint,
  system: SystemProfile,
  params: ReversePositioningParams,
): { rss_at_target_dbm: number; confidenceChecks: import('../../../models/types.js').ConfidenceCheck[] } {
  const dist = haversineDistance(
    deploymentPoint.lat, deploymentPoint.lng,
    targetPoint.lat, targetPoint.lng,
  );
  const bear = bearing(
    deploymentPoint.lat, deploymentPoint.lng,
    targetPoint.lat, targetPoint.lng,
  );

  const rssResult = calculateRSS({
    tx_power_dbm: system.tx_power_dbm,
    antenna_gain_dbi: system.antenna_gain_dbi,
    frequency_mhz: system.frequency_mhz,
    hb_m: system.antenna_height_m,
    hm_m: params.hm_m,
    distance_km: dist,
    environmentType: params.environmentType,
    reliabilityPercent: params.reliabilityPercent,
    additional_losses_db: system.additional_losses_db,
    bearingToPoint: bear,
    sectorAzimuth: system.azimuth_deg ?? 0,
    beamwidth: system.beamwidth_deg,
  });

  return {
    rss_at_target_dbm: rssResult.rss_dbm,
    confidenceChecks: rssResult.confidenceChecks,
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
): GridPointResult[] {
  return grid.map((deploymentPoint) => {
    const result = calculateReversePositioning(deploymentPoint, targetPoint, system, params);
    const summary = scoreConfidence(result.confidenceChecks);

    return {
      lat: deploymentPoint.lat,
      lng: deploymentPoint.lng,
      serving_cell_id: '',
      serving_sector_id: '',
      serving_cell_rss_dbm: 0,
      system_rss_dbm: result.rss_at_target_dbm,
      confidence: summary.overall,
      confidence_notes: result.confidenceChecks.map((c) => c.message),
      neighboring_cells: [],
    };
  });
}
