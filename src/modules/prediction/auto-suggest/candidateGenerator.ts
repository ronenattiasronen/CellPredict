import { generateGrid } from '../../grid/gridGenerator.js';
import { runComparisonSweep } from '../comparison/comparisonEngine.js';
import { computeStatistics } from '../comparison/statisticsEngine.js';
import type {
  GeoPolygon,
  GeoPoint,
  Cell,
  SystemProfile,
  EnvironmentType,
  ReliabilityLevel,
  AnalysisStatistics,
} from '../../../models/types.js';

export interface CandidateResult {
  position: GeoPoint;
  statistics: AnalysisStatistics;
  score: number; // 0-1, higher is better
  distance_to_target_km: number;
}

/**
 * Generate candidate deployment positions by running Module 3
 * at a coarse grid of positions and scoring each one.
 */
export function generateCandidates(params: {
  polygon: GeoPolygon;
  targetPoint: GeoPoint;
  cells: Cell[];
  system: SystemProfile;
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number;
  candidateResolutionM?: number; // resolution for candidate grid (default 200)
  analysisResolutionM?: number; // resolution for analysis at each candidate (default 100)
}): CandidateResult[] {
  const {
    polygon,
    targetPoint,
    cells,
    system,
    environmentType,
    reliabilityPercent,
    hm_m,
    candidateResolutionM = 200,
    analysisResolutionM = 100,
  } = params;

  // Generate candidate positions on a coarse grid
  const candidateGrid = generateGrid(polygon, candidateResolutionM);

  // Generate analysis grid (finer)
  const analysisGrid = generateGrid(polygon, analysisResolutionM);

  if (candidateGrid.length === 0 || analysisGrid.length === 0) {
    return [];
  }

  const analysisParams = {
    environmentType,
    reliabilityPercent,
    hm_m,
    technology: system.technology,
  };

  const results: CandidateResult[] = [];

  for (const candidatePos of candidateGrid) {
    // Run Module 3 comparison from this candidate position
    const comparisonResults = runComparisonSweep(
      analysisGrid,
      targetPoint,
      cells,
      { ...system }, // clone to avoid mutation
      analysisParams,
    );

    const statistics = computeStatistics(comparisonResults);

    // Calculate distance to target
    const dlat = candidatePos.lat - targetPoint.lat;
    const dlng = candidatePos.lng - targetPoint.lng;
    const distance_km = Math.sqrt(
      (dlat * 111.32) ** 2 +
        (dlng * 111.32 * Math.cos((targetPoint.lat * Math.PI) / 180)) ** 2,
    );

    // Score the candidate
    const score = scoreCandidate(statistics, distance_km);

    results.push({
      position: candidatePos,
      statistics,
      score,
      distance_to_target_km: distance_km,
    });
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);

  return results;
}

/**
 * Score a candidate position.
 * Score = 0.5 * success_rate + 0.3 * normalized_margin + 0.2 * distance_factor
 */
function scoreCandidate(
  stats: AnalysisStatistics,
  distanceKm: number,
): number {
  // Success rate component (0-1)
  const successComponent = stats.success_rate_percent / 100;

  // Margin component — normalize median margin to 0-1 range
  // Assume margins typically range from -20 to +20 dB
  const normalizedMargin = Math.max(
    0,
    Math.min(1, (stats.median_margin_db + 20) / 40),
  );

  // Distance factor — prefer closer positions (within reason)
  // Exponential decay: 1.0 at 0km, ~0.37 at 2km, ~0.14 at 4km
  const distanceFactor = Math.exp(-distanceKm / 2);

  return 0.5 * successComponent + 0.3 * normalizedMargin + 0.2 * distanceFactor;
}

/**
 * Get the top N candidates from a full candidate list.
 */
export function getTopCandidates(
  candidates: CandidateResult[],
  n: number = 5,
): CandidateResult[] {
  return candidates.slice(0, n);
}
