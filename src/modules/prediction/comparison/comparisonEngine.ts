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
  Building,
  ComparisonConfig,
} from '../../../models/types.js';
import { findServingCell } from '../serving-cell/servingCellFinder.js';
import { calculateReversePositioning, type ElevationLookupFn } from '../reverse/reversePositioning.js';
import { applyDecisionRule } from './decisionRules.js';
import { precomputeBuildingBBoxes } from '../../propagation/buildingLoss.js';

export interface ComparisonParams {
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number;
  technology: Technology;
  comparisonConfig?: ComparisonConfig;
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
  buildings?: Building[],
  elevationLookup?: ElevationLookupFn,
): GridPointResult {
  // Step 1: Find serving cell at target
  const servingResult = findServingCell(targetPoint, cells, {
    environmentType: params.environmentType,
    reliabilityPercent: params.reliabilityPercent,
    hm_m: params.hm_m,
  }, buildings, undefined, elevationLookup);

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
    buildings,
    undefined,
    elevationLookup,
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
    params.comparisonConfig,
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
  buildings?: Building[],
  elevationLookup?: ElevationLookupFn,
): GridPointResult[] {
  return grid.map((deploymentPoint) =>
    runComparisonAtPoint(targetPoint, deploymentPoint, cells, system, params, buildings, elevationLookup),
  );
}

/**
 * Run Module 3 comparison using pre-computed Module 1 results.
 *
 * Instead of re-computing serving cells, this reuses Module 1's grid data
 * (serving cell ID, RSS, neighboring cells) and only computes the system RSS
 * from the fixed deployment point to each grid point. This produces hundreds
 * of comparison results with meaningful statistics (not binary 0%/100%).
 *
 * @param module1Results - Grid points with serving cell data from Module 1
 * @param deploymentPoint - Fixed CSS system deployment position
 * @param cells - All cells (needed for Qhyst lookup)
 * @param system - CSS system profile
 * @param params - Comparison parameters (environment, reliability, technology)
 * @param buildings - Optional buildings for line-of-sight loss
 * @param elevationLookup - Optional elevation lookup for terrain diffraction loss
 * @returns Array of comparison results with decision outcomes at each grid point
 */
export function runComparisonFromModule1(
  module1Results: GridPointResult[],
  deploymentPoint: GeoPoint,
  cells: Cell[],
  system: SystemProfile,
  params: ComparisonParams,
  buildings?: Building[],
  elevationLookup?: ElevationLookupFn,
): GridPointResult[] {
  // Pre-compute building bounding boxes once for the entire comparison
  const bboxes = buildings && buildings.length > 0
    ? precomputeBuildingBBoxes(buildings)
    : undefined;

  const results: GridPointResult[] = [];

  for (const m1Result of module1Results) {
    // Skip points without serving cell data
    if (!m1Result.serving_cell_id) continue;

    const gridPoint: GeoPoint = { lat: m1Result.lat, lng: m1Result.lng };

    // Calculate system RSS from deployment point to this grid point
    const reverseResult = calculateReversePositioning(
      deploymentPoint,
      gridPoint,
      system,
      {
        environmentType: params.environmentType,
        reliabilityPercent: params.reliabilityPercent,
        hm_m: params.hm_m,
      },
      buildings,
      bboxes,
      elevationLookup,
    );

    // Build cell RSS values from Module 1 data (sorted strongest first)
    const cellRssValues = [
      m1Result.serving_cell_rss_dbm,
      ...m1Result.neighboring_cells.map((n) => n.rss_dbm),
    ].sort((a, b) => b - a);

    // Look up serving cell's Qhyst
    const servingCell = cells.find((c) => c.cell_id === m1Result.serving_cell_id);
    const servingQhyst = servingCell?.qhyst_db ?? 4;

    // Apply decision rules
    const decision = applyDecisionRule(
      params.technology,
      cellRssValues,
      m1Result.serving_cell_rss_dbm,
      servingQhyst,
      reverseResult.rss_at_target_dbm,
      system.qhyst_db,
      params.comparisonConfig,
    );

    // Combine confidence notes
    const allNotes = [
      ...m1Result.confidence_notes,
      ...reverseResult.confidenceChecks.map((c) => c.message),
    ];

    // Overall confidence = worst of serving and system
    const overallConfidence =
      m1Result.confidence === 'low' || reverseResult.confidenceChecks.some((c) => c.level === 'low')
        ? 'low'
        : m1Result.confidence === 'medium' || reverseResult.confidenceChecks.some((c) => c.level === 'medium')
          ? 'medium'
          : 'high';

    results.push({
      lat: m1Result.lat,
      lng: m1Result.lng,
      serving_cell_id: m1Result.serving_cell_id,
      serving_sector_id: m1Result.serving_sector_id,
      serving_cell_rss_dbm: m1Result.serving_cell_rss_dbm,
      system_rss_dbm: reverseResult.rss_at_target_dbm,
      decision_result: decision.result,
      margin_db: decision.margin_db,
      confidence: overallConfidence,
      confidence_notes: allNotes,
      neighboring_cells: m1Result.neighboring_cells,
    });
  }

  return results;
}

/**
 * Async chunked version of runComparisonFromModule1.
 * Processes grid points in chunks, yielding to the browser event loop between
 * each chunk to prevent OOM crashes and allow garbage collection.
 *
 * Follows the same pattern as reversePositioningSweepAsync().
 */
export async function runComparisonFromModule1Async(
  module1Results: GridPointResult[],
  deploymentPoint: GeoPoint,
  cells: Cell[],
  system: SystemProfile,
  params: ComparisonParams,
  buildings?: Building[],
  elevationLookup?: ElevationLookupFn,
  onProgress?: (percent: number) => void,
  chunkSize: number = 100,
): Promise<GridPointResult[]> {
  // Pre-compute building bounding boxes once for the entire comparison
  const bboxes = buildings && buildings.length > 0
    ? precomputeBuildingBBoxes(buildings)
    : undefined;

  const results: GridPointResult[] = [];
  const total = module1Results.length;

  for (let i = 0; i < total; i += chunkSize) {
    const end = Math.min(i + chunkSize, total);

    // Process this chunk synchronously
    for (let j = i; j < end; j++) {
      const m1Result = module1Results[j];
      // Skip points without serving cell data
      if (!m1Result.serving_cell_id) continue;

      const gridPoint: GeoPoint = { lat: m1Result.lat, lng: m1Result.lng };

      // Calculate system RSS from deployment point to this grid point
      const reverseResult = calculateReversePositioning(
        deploymentPoint,
        gridPoint,
        system,
        {
          environmentType: params.environmentType,
          reliabilityPercent: params.reliabilityPercent,
          hm_m: params.hm_m,
        },
        buildings,
        bboxes,
        elevationLookup,
      );

      // Build cell RSS values from Module 1 data (sorted strongest first)
      const cellRssValues = [
        m1Result.serving_cell_rss_dbm,
        ...m1Result.neighboring_cells.map((n) => n.rss_dbm),
      ].sort((a, b) => b - a);

      // Look up serving cell's Qhyst
      const servingCell = cells.find((c) => c.cell_id === m1Result.serving_cell_id);
      const servingQhyst = servingCell?.qhyst_db ?? 4;

      // Apply decision rules
      const decision = applyDecisionRule(
        params.technology,
        cellRssValues,
        m1Result.serving_cell_rss_dbm,
        servingQhyst,
        reverseResult.rss_at_target_dbm,
        system.qhyst_db,
        params.comparisonConfig,
      );

      // Combine confidence notes
      const allNotes = [
        ...m1Result.confidence_notes,
        ...reverseResult.confidenceChecks.map((c) => c.message),
      ];

      // Overall confidence = worst of serving and system
      const overallConfidence =
        m1Result.confidence === 'low' || reverseResult.confidenceChecks.some((c) => c.level === 'low')
          ? 'low'
          : m1Result.confidence === 'medium' || reverseResult.confidenceChecks.some((c) => c.level === 'medium')
            ? 'medium'
            : 'high';

      results.push({
        lat: m1Result.lat,
        lng: m1Result.lng,
        serving_cell_id: m1Result.serving_cell_id,
        serving_sector_id: m1Result.serving_sector_id,
        serving_cell_rss_dbm: m1Result.serving_cell_rss_dbm,
        system_rss_dbm: reverseResult.rss_at_target_dbm,
        decision_result: decision.result,
        margin_db: decision.margin_db,
        confidence: overallConfidence,
        confidence_notes: allNotes,
        neighboring_cells: m1Result.neighboring_cells,
      });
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
