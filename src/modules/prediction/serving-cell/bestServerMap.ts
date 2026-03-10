// ============================================================
// Best Server Map — Serving cell for every grid point
// ============================================================

import type { Cell, GeoPoint, GridPointResult, Building } from '../../../models/types.js';
import { findServingCell, type ServingCellParams, type ElevationLookupFn } from './servingCellFinder.js';
import { precomputeBuildingBBoxes } from '../../propagation/buildingLoss.js';

/**
 * Generate a Best Server Map: for every grid point, determine the serving cell.
 *
 * @param grid - Array of grid points
 * @param cells - Array of all cells to evaluate
 * @param params - Environment and reliability settings
 * @param buildings - Optional array of buildings for obstruction loss
 * @param elevationLookup - Optional elevation lookup for terrain diffraction loss
 * @returns Array of GridPointResult, one per grid point
 */
export function generateBestServerMap(
  grid: GeoPoint[],
  cells: Cell[],
  params: ServingCellParams,
  buildings?: Building[],
  elevationLookup?: ElevationLookupFn,
): GridPointResult[] {
  // Pre-compute building bounding boxes once for the entire grid sweep
  const bboxes = buildings && buildings.length > 0
    ? precomputeBuildingBBoxes(buildings)
    : undefined;

  return grid.map((point) => findServingCell(point, cells, params, buildings, bboxes, elevationLookup));
}
