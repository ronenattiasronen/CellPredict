// ============================================================
// Serving Cell Finder — Determines which cell serves each point
// ============================================================

/** Maximum number of neighboring cells stored per grid point.
 * 10 is sufficient: 2G decision uses rank 4, UI shows 5, 3GPP tracks 6-8. */
export const MAX_NEIGHBORS = 10;

import type {
  Cell,
  GeoPoint,
  EnvironmentType,
  ReliabilityLevel,
  GridPointResult,
  NeighboringCell,
  ConfidenceLevel,
  Building,
} from '../../../models/types.js';
import { calculateRSS } from '../../propagation/rssCalculator.js';
import { calculateBuildingLoss, type BuildingBBox } from '../../propagation/buildingLoss.js';
import { calculateTerrainLoss } from '../../propagation/terrainLoss.js';
import { scoreConfidence } from '../../confidence/confidenceScorer.js';
import { haversineDistance, bearing } from '../../../utils/geoUtils.js';
import { computeEffectiveHeight } from '../../../utils/effectiveHeight.js';
import type { ConfidenceCheck } from '../../../models/types.js';

/** Type alias for the elevation lookup function */
export type ElevationLookupFn = (lat: number, lng: number) => number | null;

export interface ServingCellParams {
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number; // mobile height, default 1.5
}

/**
 * For a single point, find the serving cell (strongest signal)
 * among all provided cells and their sectors.
 *
 * @param buildings - Optional array of buildings for obstruction loss
 * @param buildingBBoxes - Optional pre-computed bounding boxes for spatial pre-filtering
 * @param elevationLookup - Optional elevation lookup for terrain diffraction loss
 */
export function findServingCell(
  point: GeoPoint,
  cells: Cell[],
  params: ServingCellParams,
  buildings?: Building[],
  buildingBBoxes?: Map<string, BuildingBBox>,
  elevationLookup?: ElevationLookupFn,
): GridPointResult {
  const { environmentType, reliabilityPercent, hm_m } = params;

  interface CellSectorRSS {
    cell_id: string;
    sector_id: string;
    rss_dbm: number;
    distance_km: number;
    confidenceChecks: ConfidenceCheck[];
    buildingLoss_db: number;
    terrainLoss_db: number;
  }

  const allResults: CellSectorRSS[] = [];

  // Look up receiver elevation once for this grid point
  const receiverElevation = elevationLookup ? elevationLookup(point.lat, point.lng) : null;

  for (const cell of cells) {
    const dist = haversineDistance(point.lat, point.lng, cell.latitude, cell.longitude);
    const bear = bearing(cell.latitude, cell.longitude, point.lat, point.lng);

    // Calculate building loss once per cell (same tx→rx path for all sectors)
    let buildingLoss_db = 0;
    if (buildings && buildings.length > 0) {
      const blResult = calculateBuildingLoss(
        { lat: cell.latitude, lng: cell.longitude },
        cell.antenna_height_m,
        point,
        hm_m,
        buildings,
        cell.frequency_mhz,
        buildingBBoxes,
      );
      buildingLoss_db = blResult.totalLoss_db;
    }

    // Calculate terrain diffraction loss once per cell (same tx→rx path)
    let terrainLoss_db = 0;
    if (elevationLookup) {
      const tlResult = calculateTerrainLoss(
        { lat: cell.latitude, lng: cell.longitude },
        cell.antenna_height_m,
        point,
        hm_m,
        elevationLookup,
        cell.frequency_mhz,
      );
      terrainLoss_db = tlResult.totalLoss_db;
    }

    for (const sector of cell.sectors) {
      const txPower = sector.tx_power_dbm ?? cell.tx_power_dbm;
      const frequency = sector.frequency_mhz ?? cell.frequency_mhz;

      const effectiveHb = computeEffectiveHeight(cell, receiverElevation);

      const rssResult = calculateRSS({
        tx_power_dbm: txPower,
        antenna_gain_dbi: cell.antenna_gain_dbi,
        frequency_mhz: frequency,
        hb_m: effectiveHb,
        hm_m,
        distance_km: dist,
        environmentType,
        reliabilityPercent,
        additional_losses_db: 0,
        bearingToPoint: bear,
        sectorAzimuth: sector.azimuth_deg,
        beamwidth: sector.beamwidth_deg,
        building_loss_db: buildingLoss_db,
        terrain_loss_db: terrainLoss_db,
      });

      allResults.push({
        cell_id: cell.cell_id,
        sector_id: sector.sector_id,
        rss_dbm: rssResult.rss_dbm,
        distance_km: dist,
        confidenceChecks: rssResult.confidenceChecks,
        buildingLoss_db,
        terrainLoss_db,
      });
    }
  }

  // Sort by RSS descending (strongest first)
  allResults.sort((a, b) => b.rss_dbm - a.rss_dbm);

  if (allResults.length === 0) {
    return {
      lat: point.lat,
      lng: point.lng,
      serving_cell_id: '',
      serving_sector_id: '',
      serving_cell_rss_dbm: -Infinity,
      confidence: 'low',
      confidence_notes: ['No cells available'],
      neighboring_cells: [],
    };
  }

  const best = allResults[0];
  const neighbors: NeighboringCell[] = allResults.slice(1, 1 + MAX_NEIGHBORS).map((r) => ({
    cell_id: r.cell_id,
    sector_id: r.sector_id,
    rss_dbm: r.rss_dbm,
    distance_km: r.distance_km,
  }));

  // Aggregate confidence checks from serving cell
  const confidenceSummary = scoreConfidence(best.confidenceChecks);
  const confidenceNotes = [...best.confidenceChecks.map((c) => c.message)];

  // Add building obstruction confidence notes
  if (best.buildingLoss_db > 0) {
    confidenceNotes.push(
      `Path obstructed by buildings (${best.buildingLoss_db.toFixed(1)} dB loss)`,
    );
  }

  // Add terrain diffraction confidence notes
  if (best.terrainLoss_db > 0) {
    confidenceNotes.push(
      `Path obstructed by terrain (${best.terrainLoss_db.toFixed(1)} dB diffraction loss)`,
    );
  }

  return {
    lat: point.lat,
    lng: point.lng,
    serving_cell_id: best.cell_id,
    serving_sector_id: best.sector_id,
    serving_cell_rss_dbm: best.rss_dbm,
    confidence: confidenceSummary.overall as ConfidenceLevel,
    confidence_notes: confidenceNotes,
    neighboring_cells: neighbors,
  };
}
