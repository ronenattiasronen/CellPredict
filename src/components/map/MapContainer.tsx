import { MapContainer as LeafletMap, TileLayer, ZoomControl } from 'react-leaflet';
import { CellMarkers } from './CellMarkers.js';
import { SectorFans } from './SectorFans.js';
import { HeatmapLayers } from './HeatmapLayers.js';
import { DrawingTools } from './DrawingTools.js';
import { TargetMarkers } from './TargetMarkers.js';
import { DeploymentMarkers } from './DeploymentMarkers.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { MapClickHandler } from './MapClickHandler.js';
import { BuildingLayer } from './BuildingLayer.js';
import { MapBuildingFlyHandler } from './MapBuildingFlyHandler.js';
import { TerrainOverlayLayer } from './TerrainOverlayLayer.js';

// Default center: Tel Aviv, Israel
const DEFAULT_CENTER: [number, number] = [32.075, 34.78];
const DEFAULT_ZOOM = 14;

export function MapContainer() {
  const showSectors = useUISettingsStore((s) => s.showSectors);

  return (
    <LeafletMap
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      zoomControl={false}
      className="w-full h-full z-0"
      attributionControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="bottomright" />

      {/* Terrain overlay — OpenTopoMap contours/hillshading */}
      <TerrainOverlayLayer />

      {/* Cell markers — always visible */}
      <CellMarkers />

      {/* Sector fans — togglable */}
      {showSectors && <SectorFans />}

      {/* Building layer — 2.5D extruded buildings */}
      <BuildingLayer />
      <MapBuildingFlyHandler />

      {/* Heatmap layers — per-layer visibility */}
      <HeatmapLayers />

      {/* Drawing tools for polygon */}
      <DrawingTools />

      {/* Target and deployment markers */}
      <TargetMarkers />
      <DeploymentMarkers />

      {/* Click handler for placing markers */}
      <MapClickHandler />
    </LeafletMap>
  );
}
