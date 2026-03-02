// ============================================================
// Best Server Map — Serving cell for every grid point
// ============================================================

import type { Cell, GeoPoint, GridPointResult, Building } from '../../../models/types.js';
import { findServingCell, type ServingCellParams } from './servingCellFinder.js';

/**
 * Generate a Best Server Map: for every grid point, determine the serving cell.
 *
 * @param grid - Array of grid points
 * @param cells - Array of all cells to evaluate
 * @param params - Environment and reliability settings
 * @param buildings - Optional array of buildings for obstruction loss
 * @returns Array of GridPointResult, one per grid point
 */
export function generateBestServerMap(
  grid: GeoPoint[],
  cells: Cell[],
  params: ServingCellParams,
  buildings?: Building[],
): GridPointResult[] {
  return grid.map((point) => findServingCell(point, cells, params, buildings));
}
