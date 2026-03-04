// ============================================================
// OpenStreetMap Building Fetcher — Overpass API
// ============================================================
// Fetches building outlines from OpenStreetMap for a given bounding box.
// Uses the Overpass API (free, no auth required).

import type { Building, BuildingMaterial } from '../models/types.js';

const OVERPASS_API = 'https://overpass-api.de/api/interpreter';

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

function generateId(): string {
  return `osm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function extractHeight(tags: Record<string, string>): number {
  if (tags['height']) {
    const h = parseFloat(tags['height']);
    if (!isNaN(h)) return h;
  }
  if (tags['building:levels']) {
    const levels = parseInt(tags['building:levels'], 10);
    if (!isNaN(levels)) return levels * 3;
  }
  return 12; // default ~4 floors
}

function extractMaterial(tags: Record<string, string>): BuildingMaterial {
  const mat = (tags['building:material'] ?? '').toLowerCase();
  if (mat.includes('concrete') || mat.includes('brick')) return 'concrete';
  if (mat.includes('glass')) return 'glass';
  if (mat.includes('wood')) return 'wood';
  return 'mixed';
}

/**
 * Fetch building outlines from OpenStreetMap using the Overpass API.
 *
 * @param bounds - { south, west, north, east } lat/lng bounding box
 * @returns Array of Building objects with polygon and height data
 */
export async function fetchBuildingsFromOSM(bounds: {
  south: number;
  west: number;
  north: number;
  east: number;
}): Promise<Building[]> {
  const { south, west, north, east } = bounds;

  // Overpass query: get all building ways with geometry
  const query = `
    [out:json][timeout:30];
    way["building"](${south},${west},${north},${east});
    out body geom;
  `;

  const response = await fetch(OVERPASS_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) {
    throw new Error(`Overpass API error: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as OverpassResponse;
  const buildings: Building[] = [];

  for (const element of data.elements) {
    if (element.type !== 'way' || !element.geometry || element.geometry.length < 3) {
      continue;
    }

    const tags = element.tags ?? {};

    // Convert Overpass geometry to [lng, lat] coordinate ring
    const polygon = element.geometry.map((node) => [node.lon, node.lat]);

    // Ensure ring is closed
    const first = polygon[0];
    const last = polygon[polygon.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      polygon.push([...first]);
    }

    // Build a meaningful name from available OSM tags
    let name = '';
    if (tags['name']) {
      name = tags['name'];
    } else if (tags['addr:housenumber'] && tags['addr:street']) {
      name = `${tags['addr:housenumber']} ${tags['addr:street']}`;
    } else if (tags['addr:street']) {
      name = tags['addr:street'];
    }

    buildings.push({
      id: generateId(),
      polygon,
      height_m: extractHeight(tags),
      floors: tags['building:levels'] ? parseInt(tags['building:levels'], 10) : undefined,
      material: extractMaterial(tags),
      name,
    });
  }

  // Add sequential index to buildings without unique names for identification
  let unnamedIdx = 1;
  for (const b of buildings) {
    if (!b.name) {
      b.name = `Building #${unnamedIdx++}`;
    }
  }

  return buildings;
}
