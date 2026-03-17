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

/**
 * Async chunked version of generateBestServerMap.
 * Processes grid points in chunks, yielding to the browser event loop between
 * each chunk to prevent OOM crashes and allow garbage collection.
 *
 * Follows the same pattern as reversePositioningSweepAsync().
 *
 * @param grid - Array of grid points
 * @param cells - Array of all cells to evaluate
 * @param params - Environment and reliability settings
 * @param buildings - Optional array of buildings for obstruction loss
 * @param elevationLookup - Optional elevation lookup for terrain diffraction loss
 * @param onProgress - Optional callback receiving sweep progress (0-100)
 * @param chunkSize - Number of points per chunk (default 100)
 * @returns Promise resolving to array of GridPointResult, one per grid point
 */
export async function generateBestServerMapAsync(
  grid: GeoPoint[],
  cells: Cell[],
  params: ServingCellParams,
  buildings?: Building[],
  elevationLookup?: ElevationLookupFn,
  onProgress?: (percent: number) => void,
  chunkSize: number = 100,
): Promise<GridPointResult[]> {
  // Pre-compute building bounding boxes once for the entire grid sweep
  const bboxes = buildings && buildings.length > 0
    ? precomputeBuildingBBoxes(buildings)
    : undefined;

  const results: GridPointResult[] = [];
  const total = grid.length;

  for (let i = 0; i < total; i += chunkSize) {
    const end = Math.min(i + chunkSize, total);

    // Process this chunk synchronously
    for (let j = i; j < end; j++) {
      results.push(findServingCell(grid[j], cells, params, buildings, bboxes, elevationLookup));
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
