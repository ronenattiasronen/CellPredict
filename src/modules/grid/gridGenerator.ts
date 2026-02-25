// ============================================================
// Grid Generator — Creates grid of points within a polygon
// ============================================================

import type { GeoPoint, GeoPolygon } from '../../models/types.js';
import * as turf from '@turf/turf';

/**
 * Generate a grid of evenly-spaced points within a polygon.
 *
 * @param polygon - Polygon boundary (GeoJSON-style coordinates)
 * @param resolution_m - Grid spacing in meters
 * @returns Array of { lat, lng } points inside the polygon
 */
export function generateGrid(polygon: GeoPolygon, resolution_m: number): GeoPoint[] {
  // Convert to Turf polygon
  const turfPolygon = turf.polygon(polygon.coordinates);

  // Get bounding box
  const bbox = turf.bbox(turfPolygon);

  // Convert resolution from meters to approximate degrees
  // At ~32°N latitude (Israel), 1 degree lat ≈ 111 km, 1 degree lng ≈ 94 km
  const cellSizeKm = resolution_m / 1000;

  // Create point grid within bounding box
  const pointGrid = turf.pointGrid(bbox, cellSizeKm, {
    units: 'kilometers',
  });

  // Filter to only points inside the polygon
  const pointsInside: GeoPoint[] = [];
  for (const feature of pointGrid.features) {
    if (turf.booleanPointInPolygon(feature, turfPolygon)) {
      const [lng, lat] = feature.geometry.coordinates;
      pointsInside.push({ lat, lng });
    }
  }

  return pointsInside;
}
