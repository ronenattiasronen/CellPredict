// ============================================================
// Terrain Overlay Layer — OpenTopoMap semi-transparent overlay
// ============================================================
// Renders OpenTopoMap tiles at partial opacity on top of the
// base OSM map, showing contour lines, hillshading, and
// elevation markings. Purely cosmetic — terrain calculations
// are independent (handled by terrainLoss.ts + elevationDbService).

import { TileLayer } from 'react-leaflet';
import { useTerrainStore } from '../../stores/terrainStore.js';

const OPENTOPOMAP_URL = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
const OPENTOPOMAP_ATTRIBUTION =
  'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, ' +
  '<a href="http://viewfinderpanoramas.org">SRTM</a> | ' +
  'Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> ' +
  '(<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)';

export function TerrainOverlayLayer() {
  const showTerrainOverlay = useTerrainStore((s) => s.showTerrainOverlay);

  if (!showTerrainOverlay) return null;

  return (
    <TileLayer
      url={OPENTOPOMAP_URL}
      attribution={OPENTOPOMAP_ATTRIBUTION}
      opacity={0.5}
      maxZoom={17}
      zIndex={2}
    />
  );
}
