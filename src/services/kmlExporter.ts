import type { Cell, GeoPoint, GridPointResult } from '../models/types.js';
import {
  getColorForValue,
  DETAILED_RSS_COLORS,
  DETAILED_DECISION_COLORS,
  FAILURE_COLOR,
  PARTIAL_COLOR,
} from '../constants/heatmapColors.js';

/**
 * Generate KML document string for export.
 */
export function generateKML(params: {
  cells: Cell[];
  results?: GridPointResult[];
  targetPoint?: GeoPoint | null;
  deploymentPoint?: GeoPoint | null;
  gridResolutionM?: number;
  title?: string;
}): string {
  const {
    cells,
    results = [],
    targetPoint,
    deploymentPoint,
    gridResolutionM = 50,
    title = 'CellPredict Export',
  } = params;

  const kmlParts: string[] = [];

  kmlParts.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  kmlParts.push(`<kml xmlns="http://www.opengis.net/kml/2.2">`);
  kmlParts.push(`<Document>`);
  kmlParts.push(`<name>${escapeXml(title)}</name>`);

  // --- Cell markers ---
  if (cells.length > 0) {
    kmlParts.push(`<Folder><name>Cell Sites</name>`);
    for (const cell of cells) {
      kmlParts.push(`<Placemark>`);
      kmlParts.push(`<name>${escapeXml(cell.name)}</name>`);
      kmlParts.push(
        `<description>${escapeXml(cell.cell_id)} - ${cell.technology} ${cell.frequency_mhz}MHz</description>`,
      );
      kmlParts.push(
        `<Point><coordinates>${cell.longitude},${cell.latitude},0</coordinates></Point>`,
      );
      kmlParts.push(`</Placemark>`);

      // Sector fans as polygons
      for (const sector of cell.sectors) {
        const fanCoords = generateFanCoords(
          cell.latitude,
          cell.longitude,
          sector.azimuth_deg,
          sector.beamwidth_deg,
          300,
        );
        kmlParts.push(`<Placemark>`);
        kmlParts.push(
          `<name>${escapeXml(sector.sector_id)}</name>`,
        );
        kmlParts.push(`<Style><PolyStyle>`);
        kmlParts.push(`<color>4000ff00</color>`);
        kmlParts.push(`</PolyStyle><LineStyle><color>ff00ff00</color><width>1</width></LineStyle></Style>`);
        kmlParts.push(`<Polygon><outerBoundaryIs><LinearRing>`);
        kmlParts.push(
          `<coordinates>${fanCoords.map((c) => `${c[1]},${c[0]},0`).join(' ')}</coordinates>`,
        );
        kmlParts.push(`</LinearRing></outerBoundaryIs></Polygon>`);
        kmlParts.push(`</Placemark>`);
      }
    }
    kmlParts.push(`</Folder>`);
  }

  // --- Target marker ---
  if (targetPoint) {
    kmlParts.push(`<Placemark>`);
    kmlParts.push(`<name>Target Point</name>`);
    kmlParts.push(`<Style><IconStyle><color>ff0000ff</color></IconStyle></Style>`);
    kmlParts.push(
      `<Point><coordinates>${targetPoint.lng},${targetPoint.lat},0</coordinates></Point>`,
    );
    kmlParts.push(`</Placemark>`);
  }

  // --- Deployment marker ---
  if (deploymentPoint) {
    kmlParts.push(`<Placemark>`);
    kmlParts.push(`<name>Deployment Position</name>`);
    kmlParts.push(`<Style><IconStyle><color>ff00ff00</color></IconStyle></Style>`);
    kmlParts.push(
      `<Point><coordinates>${deploymentPoint.lng},${deploymentPoint.lat},0</coordinates></Point>`,
    );
    kmlParts.push(`</Placemark>`);
  }

  // --- Heatmap results as colored polygons ---
  if (results.length > 0) {
    kmlParts.push(`<Folder><name>Coverage Heatmap</name>`);

    const cellSizeDeg = gridResolutionM / 111320;

    for (const r of results) {
      const color = getResultColor(r);
      const kmlColor = rgbToKmlColor(color, 0.6);

      const cellSizeLngDeg =
        gridResolutionM /
        (111320 * Math.cos((r.lat * Math.PI) / 180));

      const half = cellSizeDeg / 2;
      const halfLng = cellSizeLngDeg / 2;

      kmlParts.push(`<Placemark>`);
      kmlParts.push(`<Style><PolyStyle><color>${kmlColor}</color></PolyStyle><LineStyle><width>0</width></LineStyle></Style>`);
      kmlParts.push(`<Polygon><outerBoundaryIs><LinearRing>`);
      kmlParts.push(
        `<coordinates>${r.lng - halfLng},${r.lat - half},0 ${r.lng + halfLng},${r.lat - half},0 ${r.lng + halfLng},${r.lat + half},0 ${r.lng - halfLng},${r.lat + half},0 ${r.lng - halfLng},${r.lat - half},0</coordinates>`,
      );
      kmlParts.push(`</LinearRing></outerBoundaryIs></Polygon>`);
      kmlParts.push(`</Placemark>`);
    }
    kmlParts.push(`</Folder>`);
  }

  kmlParts.push(`</Document></kml>`);
  return kmlParts.join('\n');
}

function getResultColor(r: GridPointResult): string {
  if (r.decision_result !== undefined && r.margin_db !== undefined) {
    if (r.decision_result === 'FAILURE') return FAILURE_COLOR;
    if (r.decision_result === 'PARTIAL') return PARTIAL_COLOR;
    return getColorForValue(r.margin_db, DETAILED_DECISION_COLORS) ?? '#006400';
  }
  const rss = r.system_rss_dbm ?? r.serving_cell_rss_dbm;
  return getColorForValue(rss, DETAILED_RSS_COLORS) ?? '#808080';
}

function generateFanCoords(
  lat: number,
  lng: number,
  azimuth: number,
  beamwidth: number,
  radiusM: number,
): [number, number][] {
  const coords: [number, number][] = [[lat, lng]];

  const halfBeam = beamwidth >= 360 ? 180 : beamwidth / 2;
  const startAngle = azimuth - halfBeam;
  const endAngle = azimuth + halfBeam;
  const step = 5;

  for (let angle = startAngle; angle <= endAngle; angle += step) {
    const rad = ((90 - angle) * Math.PI) / 180;
    const dlat = (radiusM * Math.sin(rad)) / 111320;
    const dlng =
      (radiusM * Math.cos(rad)) /
      (111320 * Math.cos((lat * Math.PI) / 180));
    coords.push([lat + dlat, lng + dlng]);
  }

  coords.push([lat, lng]);
  return coords;
}

/**
 * Convert hex color (#RRGGBB) to KML color (aaBBGGRR).
 */
function rgbToKmlColor(hex: string, alpha: number = 1): string {
  const r = hex.slice(1, 3);
  const g = hex.slice(3, 5);
  const b = hex.slice(5, 7);
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
  return `${a}${b}${g}${r}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Trigger download of KML content as a file.
 */
export function downloadKML(kmlContent: string, filename: string = 'cellpredict-export.kml'): void {
  const blob = new Blob([kmlContent], { type: 'application/vnd.google-earth.kml+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
