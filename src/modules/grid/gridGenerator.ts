// ============================================================
// Grid Generator — Creates grid of points within a polygon
// ============================================================

import type { GeoPoint, GeoPolygon } from '../../models/types.js';
import * as turf from '@turf/turf';

/** Maximum grid points allowed as a safety guardrail against OOM. */
export const MAX_GRID_POINTS = 50_000;

/**
 * Error thrown when a grid would exceed the safety cap.
 */
export class GridTooLargeError extends Error {
  public readonly pointCount: number;
  public readonly cap: number;

  constructor(pointCount: number, cap: number) {
    super(
      `Grid would contain ${pointCount} points, exceeding the safety cap of ${cap}. ` +
      `Increase the grid resolution (larger meters value) or reduce the polygon area.`,
    );
    this.name = 'GridTooLargeError';
    this.pointCount = pointCount;
    this.cap = cap;
  }
}

/**
 * Generate a grid of evenly-spaced points within a polygon.
 * Buffers the polygon by half a grid cell to include boundary points
 * and prevent edge gaps at high resolution.
 *
 * @param polygon - Polygon boundary (GeoJSON-style coordinates)
 * @param resolution_m - Grid spacing in meters
 * @returns Array of { lat, lng } points inside the (buffered) polygon
 */
/**
 * Estimate the number of grid points for a bounding box at a given resolution.
 * Used as a pre-check before allocating the actual grid.
 */
function estimateBboxGridPoints(bbox: [number, number, number, number], cellSizeKm: number): number {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const widthKm = (maxLng - minLng) * 111.32 * Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const heightKm = (maxLat - minLat) * 111.32;
  return Math.ceil(widthKm / cellSizeKm) * Math.ceil(heightKm / cellSizeKm);
}

export function generateGrid(polygon: GeoPolygon, resolution_m: number): GeoPoint[] {
  const turfPolygon = turf.polygon(polygon.coordinates);
  const bbox = turf.bbox(turfPolygon) as [number, number, number, number];
  const cellSizeKm = resolution_m / 1000;

  // Pre-check: estimate point count BEFORE allocating to prevent OOM
  const estimated = estimateBboxGridPoints(bbox, cellSizeKm);
  if (estimated > MAX_GRID_POINTS) {
    throw new GridTooLargeError(estimated, MAX_GRID_POINTS);
  }

  // Buffer polygon by half a grid cell to include boundary points
  const bufferKm = cellSizeKm / 2;
  const buffered = turf.buffer(turfPolygon, bufferKm, { units: 'kilometers' });
  if (!buffered) return [];

  const pointGrid = turf.pointGrid(bbox, cellSizeKm, {
    units: 'kilometers',
  });

  // Filter points inside the buffered polygon (catches boundary points)
  const pointsInside: GeoPoint[] = [];
  for (const feature of pointGrid.features) {
    if (turf.booleanPointInPolygon(feature, buffered)) {
      const [lng, lat] = feature.geometry.coordinates;
      pointsInside.push({ lat, lng });
    }
  }

  return pointsInside;
}

/**
 * Generate an expanded rectangular grid that extends beyond the polygon.
 * Used for Module 2 (Reverse Positioning) where the heatmap should
 * stretch until signal drops below reception threshold.
 *
 * @param polygon - Reference polygon (grid is centered on its bbox)
 * @param resolution_m - Grid spacing in meters
 * @param bufferKm - How far beyond the polygon bbox to extend (in km)
 * @returns Array of { lat, lng } points covering the expanded area
 */
export function generateExpandedGrid(
  polygon: GeoPolygon,
  resolution_m: number,
  bufferKm: number,
): GeoPoint[] {
  const turfPolygon = turf.polygon(polygon.coordinates);
  const [minLng, minLat, maxLng, maxLat] = turf.bbox(turfPolygon);
  const cellSizeKm = resolution_m / 1000;

  // Convert buffer from km to approximate degrees
  const centerLat = (minLat + maxLat) / 2;
  const latBuffer = bufferKm / 111.32;
  const lngBuffer = bufferKm / (111.32 * Math.cos((centerLat * Math.PI) / 180));

  // Expanded bounding box
  const expandedBbox: [number, number, number, number] = [
    minLng - lngBuffer,
    minLat - latBuffer,
    maxLng + lngBuffer,
    maxLat + latBuffer,
  ];

  // Pre-check: estimate point count BEFORE allocating to prevent OOM
  const estimated = estimateBboxGridPoints(expandedBbox, cellSizeKm);
  if (estimated > MAX_GRID_POINTS) {
    throw new GridTooLargeError(estimated, MAX_GRID_POINTS);
  }

  const pointGrid = turf.pointGrid(expandedBbox, cellSizeKm, {
    units: 'kilometers',
  });

  // No polygon filtering — include ALL points in the expanded bbox
  const points: GeoPoint[] = [];
  for (const feature of pointGrid.features) {
    const [lng, lat] = feature.geometry.coordinates;
    points.push({ lat, lng });
  }

  return points;
}
