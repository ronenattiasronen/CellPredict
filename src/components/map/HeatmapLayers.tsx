import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import {
  DETAILED_RSS_COLORS,
  BINARY_RSS_COLORS,
  DETAILED_DECISION_COLORS,
  PARTIAL_COLOR,
  FAILURE_COLOR,
  getColorForValue,
} from '../../constants/heatmapColors.js';
import type { GridPointResult, HeatmapProfile, AnalysisLayer } from '../../models/types.js';

/**
 * Canvas-based heatmap layer that renders GridPointResults as colored rectangles.
 * Extends L.GridLayer for efficient tile-based rendering.
 */
class HeatmapCanvasLayer extends L.GridLayer {
  private results: GridPointResult[] = [];
  private profile: HeatmapProfile = 'detailed';
  private gridResolutionM: number = 50;

  setData(
    results: GridPointResult[],
    profile: HeatmapProfile,
    gridResolutionM: number,
  ) {
    this.results = results;
    this.profile = profile;
    this.gridResolutionM = gridResolutionM;
    this.redraw();
  }

  createTile(coords: L.Coords): HTMLElement {
    const tile = document.createElement('canvas');
    const tileSize = this.getTileSize();
    tile.width = tileSize.x;
    tile.height = tileSize.y;

    const ctx = tile.getContext('2d');
    if (!ctx || this.results.length === 0) return tile;

    const map = this._map;
    if (!map) return tile;

    const nwPoint = coords.scaleBy(tileSize);
    const sePoint = nwPoint.add(tileSize);
    const nw = map.unproject(nwPoint, coords.z);
    const se = map.unproject(sePoint, coords.z);

    const bounds = L.latLngBounds(
      L.latLng(se.lat, nw.lng),
      L.latLng(nw.lat, se.lng),
    );

    const latPad = (this.gridResolutionM / 111320) * 1.5;
    const lngPad =
      (this.gridResolutionM /
        (111320 * Math.cos((bounds.getCenter().lat * Math.PI) / 180))) *
      1.5;
    const expandedBounds = L.latLngBounds(
      L.latLng(bounds.getSouth() - latPad, bounds.getWest() - lngPad),
      L.latLng(bounds.getNorth() + latPad, bounds.getEast() + lngPad),
    );

    const tileResults = this.results.filter((r) =>
      expandedBounds.contains(L.latLng(r.lat, r.lng)),
    );

    if (tileResults.length === 0) return tile;

    const cellSizeDeg = this.gridResolutionM / 111320;
    const centerLat = bounds.getCenter().lat;
    const cellSizeLngDeg =
      this.gridResolutionM /
      (111320 * Math.cos((centerLat * Math.PI) / 180));

    for (const result of tileResults) {
      const color = this.getColor(result);
      if (!color) continue;

      const topLeft = map.project(
        L.latLng(result.lat + cellSizeDeg / 2, result.lng - cellSizeLngDeg / 2),
        coords.z,
      );
      const bottomRight = map.project(
        L.latLng(result.lat - cellSizeDeg / 2, result.lng + cellSizeLngDeg / 2),
        coords.z,
      );

      const x = topLeft.x - nwPoint.x;
      const y = topLeft.y - nwPoint.y;
      const w = bottomRight.x - topLeft.x;
      const h = bottomRight.y - topLeft.y;

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.65;
      // Use Math.ceil + 1px overlap to prevent sub-pixel gaps between adjacent cells
      ctx.fillRect(x, y, Math.ceil(w) + 1, Math.ceil(h) + 1);
    }

    return tile;
  }

  private getColor(result: GridPointResult): string | null {
    if (result.decision_result !== undefined && result.margin_db !== undefined) {
      return this.getDecisionColor(result);
    }

    const rss = result.system_rss_dbm ?? result.serving_cell_rss_dbm;
    const bands = this.profile === 'binary' ? BINARY_RSS_COLORS : DETAILED_RSS_COLORS;
    return getColorForValue(rss, bands);
  }

  private getDecisionColor(result: GridPointResult): string {
    if (this.profile === 'binary') {
      return result.decision_result === 'SUCCESS' ? '#00AA00' : '#FF0000';
    }

    if (result.decision_result === 'FAILURE') return FAILURE_COLOR;
    if (result.decision_result === 'PARTIAL') return PARTIAL_COLOR;

    return getColorForValue(result.margin_db ?? 0, DETAILED_DECISION_COLORS) ?? '#006400';
  }
}

/**
 * Renders a single analysis layer as a canvas heatmap on the map.
 */
function SingleHeatmapLayer({ layer }: { layer: AnalysisLayer }) {
  const map = useMap();
  const layerRef = useRef<HeatmapCanvasLayer | null>(null);
  const profile = useUISettingsStore((s) => s.heatmapProfile);
  const resolution = useUISettingsStore((s) => s.gridResolutionM);

  useEffect(() => {
    const canvasLayer = new HeatmapCanvasLayer({ opacity: 1 });
    canvasLayer.addTo(map);
    layerRef.current = canvasLayer;

    return () => {
      map.removeLayer(canvasLayer);
      layerRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    if (layerRef.current) {
      layerRef.current.setData(layer.results, profile, resolution);
    }
  }, [layer.results, profile, resolution]);

  return null;
}

/**
 * Renders all visible analysis layers as heatmaps.
 * Each visible layer gets its own canvas layer instance.
 */
export function HeatmapLayers() {
  const layers = useMapInteractionStore((s) => s.layers);
  const visibleLayers = layers.filter((l) => l.visible);

  if (visibleLayers.length === 0) return null;

  return (
    <>
      {visibleLayers.map((layer) => (
        <SingleHeatmapLayer key={layer.id} layer={layer} />
      ))}
    </>
  );
}
