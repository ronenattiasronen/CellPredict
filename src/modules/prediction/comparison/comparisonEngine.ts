// ============================================================
// Comparison Engine — Module 3 core logic
// ============================================================
// Combines serving cell data + system RSS + decision rules

import type {
  Cell,
  SystemProfile,
  GeoPoint,
  EnvironmentType,
  ReliabilityLevel,
  GridPointResult,
  Technology,
} from '../../../models/types.js';
import { findServingCell } from '../serving-cell/servingCellFinder.js';
import { calculateReversePositioning } from '../reverse/reversePositioning.js';
import { applyDecisionRule } from './decisionRules.js';

export interface ComparisonParams {
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number;
  technology: Technology;
}

/**
 * Run Module 3 comparison for a single target point from a single deployment position.
 *
 * 1. Find serving cell at target point (Module 1)
 * 2. Calculate system RSS at target from deployment position (Module 2)
 * 3. Apply decision rules based on technology
 */
export function runComparisonAtPoint(
  targetPoint: GeoPoint,
  deploymentPoint: GeoPoint,
  cells: Cell[],
  system: SystemProfile,
  params: ComparisonParams,
): GridPointResult {
  // Step 1: Find serving cell at target
  const servingResult = findServingCell(targetPoint, cells, {
    environmentType: params.environmentType,
    reliabilityPercent: params.reliabilityPercent,
    hm_m: params.hm_m,
  });

  // Step 2: Calculate system RSS at target from deployment position
  const reverseResult = calculateReversePositioning(
    deploymentPoint,
    targetPoint,
    system,
    {
      environmentType: params.environmentType,
      reliabilityPercent: params.reliabilityPercent,
      hm_m: params.hm_m,
    },
  );

  // Step 3: Apply decision rules
  const cellRssValues = [
    servingResult.serving_cell_rss_dbm,
    ...servingResult.neighboring_cells.map((n) => n.rss_dbm),
  ].sort((a, b) => b - a); // sorted strongest first

  // Find serving cell's Qhyst
  const servingCell = cells.find((c) => c.cell_id === servingResult.serving_cell_id);
  const servingQhyst = servingCell?.qhyst_db ?? 4;

  const decision = applyDecisionRule(
    params.technology,
    cellRssValues,
    servingResult.serving_cell_rss_dbm,
    servingQhyst,
    reverseResult.rss_at_target_dbm,
    system.qhyst_db,
  );

  // Combine confidence notes
  const allNotes = [
    ...servingResult.confidence_notes,
    ...reverseResult.confidenceChecks.map((c) => c.message),
  ];

  // Overall confidence = worst of serving and system
  const overallConfidence =
    servingResult.confidence === 'low' || reverseResult.confidenceChecks.some((c) => c.level === 'low')
      ? 'low'
      : servingResult.confidence === 'medium' || reverseResult.confidenceChecks.some((c) => c.level === 'medium')
        ? 'medium'
        : 'high';

  return {
    lat: targetPoint.lat,
    lng: targetPoint.lng,
    serving_cell_id: servingResult.serving_cell_id,
    serving_sector_id: servingResult.serving_sector_id,
    serving_cell_rss_dbm: servingResult.serving_cell_rss_dbm,
    system_rss_dbm: reverseResult.rss_at_target_dbm,
    decision_result: decision.result,
    margin_db: decision.margin_db,
    confidence: overallConfidence,
    confidence_notes: allNotes,
    neighboring_cells: servingResult.neighboring_cells,
  };
}

/**
 * Run Module 3 comparison across a grid of deployment positions.
 */
export function runComparisonSweep(
  grid: GeoPoint[],
  targetPoint: GeoPoint,
  cells: Cell[],
  system: SystemProfile,
  params: ComparisonParams,
): GridPointResult[] {
  return grid.map((deploymentPoint) =>
    runComparisonAtPoint(targetPoint, deploymentPoint, cells, system, params),
  );
}
