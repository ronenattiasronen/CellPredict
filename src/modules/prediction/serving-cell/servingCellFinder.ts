// ============================================================
// Serving Cell Finder — Determines which cell serves each point
// ============================================================

import type {
  Cell,
  GeoPoint,
  EnvironmentType,
  ReliabilityLevel,
  GridPointResult,
  NeighboringCell,
  ConfidenceLevel,
} from '../../../models/types.js';
import { calculateRSS } from '../../propagation/rssCalculator.js';
import { scoreConfidence } from '../../confidence/confidenceScorer.js';
import { haversineDistance, bearing } from '../../../utils/geoUtils.js';
import type { ConfidenceCheck } from '../../../models/types.js';

export interface ServingCellParams {
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number; // mobile height, default 1.5
}

/**
 * For a single point, find the serving cell (strongest signal)
 * among all provided cells and their sectors.
 */
export function findServingCell(
  point: GeoPoint,
  cells: Cell[],
  params: ServingCellParams,
): GridPointResult {
  const { environmentType, reliabilityPercent, hm_m } = params;

  interface CellSectorRSS {
    cell_id: string;
    sector_id: string;
    rss_dbm: number;
    distance_km: number;
    confidenceChecks: ConfidenceCheck[];
  }

  const allResults: CellSectorRSS[] = [];

  for (const cell of cells) {
    const dist = haversineDistance(point.lat, point.lng, cell.latitude, cell.longitude);
    const bear = bearing(cell.latitude, cell.longitude, point.lat, point.lng);

    for (const sector of cell.sectors) {
      const txPower = sector.tx_power_dbm ?? cell.tx_power_dbm;
      const frequency = sector.frequency_mhz ?? cell.frequency_mhz;

      const rssResult = calculateRSS({
        tx_power_dbm: txPower,
        antenna_gain_dbi: cell.antenna_gain_dbi,
        frequency_mhz: frequency,
        hb_m: cell.antenna_height_m,
        hm_m,
        distance_km: dist,
        environmentType,
        reliabilityPercent,
        additional_losses_db: 0,
        bearingToPoint: bear,
        sectorAzimuth: sector.azimuth_deg,
        beamwidth: sector.beamwidth_deg,
      });

      allResults.push({
        cell_id: cell.cell_id,
        sector_id: sector.sector_id,
        rss_dbm: rssResult.rss_dbm,
        distance_km: dist,
        confidenceChecks: rssResult.confidenceChecks,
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
  const neighbors: NeighboringCell[] = allResults.slice(1).map((r) => ({
    cell_id: r.cell_id,
    sector_id: r.sector_id,
    rss_dbm: r.rss_dbm,
    distance_km: r.distance_km,
  }));

  // Aggregate confidence checks from serving cell
  const confidenceSummary = scoreConfidence(best.confidenceChecks);
  const confidenceNotes = best.confidenceChecks.map((c) => c.message);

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
