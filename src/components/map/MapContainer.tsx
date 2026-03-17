import { useEffect } from 'react';
import { MapContainer as LeafletMap, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import { CellMarkers } from './CellMarkers.js';
import { SectorFans } from './SectorFans.js';
import { HeatmapLayers } from './HeatmapLayers.js';
import { DrawingTools } from './DrawingTools.js';
import { TargetMarkers } from './TargetMarkers.js';
import { DeploymentMarkers } from './DeploymentMarkers.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { MapClickHandler } from './MapClickHandler.js';
import { BuildingLayer } from './BuildingLayer.js';
import { MapBuildingFlyHandler } from './MapBuildingFlyHandler.js';
import { TerrainOverlayLayer } from './TerrainOverlayLayer.js';

// Default center: Tel Aviv, Israel
const DEFAULT_CENTER: [number, number] = [32.075, 34.78];
const DEFAULT_ZOOM = 14;

/** Watches for pending fitBounds requests and applies them to the map. */
function FitBoundsWatcher() {
  const map = useMap();
  const pendingFitBounds = useMapInteractionStore((s) => s.pendingFitBounds);
  const setPendingFitBounds = useMapInteractionStore((s) => s.setPendingFitBounds);

  useEffect(() => {
    if (pendingFitBounds) {
      map.fitBounds(pendingFitBounds, { padding: [30, 30] });
      setPendingFitBounds(null);
    }
  }, [pendingFitBounds, map, setPendingFitBounds]);

  return null;
}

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

      {/* Auto-fit bounds when sample data is loaded */}
      <FitBoundsWatcher />
    </LeafletMap>
  );
}
