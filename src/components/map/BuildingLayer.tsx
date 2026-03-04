import { useEffect, useRef, useCallback } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useBuildingStore } from '../../stores/buildingStore.js';
import type { Building } from '../../models/types.js';

/** Check if a point [lng, lat] is inside a polygon ring using ray-casting */
function pointInPolygon(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

// Height-to-pixel scale at zoom level 16 (reference)
const HEIGHT_SCALE_BASE = 0.4;
// Min height for isometric offset (prevents zero-height artifacts)
const MIN_OFFSET_PX = 2;
// Isometric angle direction (light from top-left)
const ISO_DX = -0.5;
const ISO_DY = -0.8;

/**
 * 2.5D building renderer using Leaflet's GridLayer with canvas tiles.
 * Draws buildings as isometric extruded blocks with footprint, walls, and roof.
 * Supports selected building highlighting and name/height labels at high zoom.
 */
class BuildingCanvasLayer extends L.GridLayer {
  private buildings: Building[] = [];
  private selectedId: string | null = null;

  setData(buildings: Building[], selectedId: string | null) {
    this.buildings = buildings;
    this.selectedId = selectedId;
    this.redraw();
  }

  createTile(coords: L.Coords): HTMLElement {
    const tile = document.createElement('canvas');
    const tileSize = this.getTileSize();
    tile.width = tileSize.x;
    tile.height = tileSize.y;

    const ctx = tile.getContext('2d');
    if (!ctx || this.buildings.length === 0) return tile;

    const map = this._map;
    if (!map) return tile;

    const nwPoint = coords.scaleBy(tileSize);
    const nw = map.unproject(nwPoint, coords.z);
    const se = map.unproject(nwPoint.add(tileSize), coords.z);

    // Expand bounds to catch buildings that might extend into tile
    const latPad = 0.002;
    const lngPad = 0.002;
    const tileBounds = L.latLngBounds(
      L.latLng(se.lat - latPad, nw.lng - lngPad),
      L.latLng(nw.lat + latPad, se.lng + lngPad),
    );

    // Height scale factor adjusts with zoom
    const zoomFactor = Math.pow(2, coords.z - 16);
    const heightScale = HEIGHT_SCALE_BASE * zoomFactor;

    // Draw buildings, selected last so it renders on top
    let selectedBuilding: Building | null = null;

    for (const building of this.buildings) {
      if (building.polygon.length < 3) continue;
      const [lng0, lat0] = building.polygon[0];
      if (!tileBounds.contains(L.latLng(lat0, lng0))) continue;

      if (building.id === this.selectedId) {
        selectedBuilding = building;
        continue; // draw last
      }
      this.drawBuilding(ctx, building, map, coords, nwPoint, heightScale, false);
    }

    // Draw selected building on top
    if (selectedBuilding) {
      this.drawBuilding(ctx, selectedBuilding, map, coords, nwPoint, heightScale, true);
    }

    return tile;
  }

  private drawBuilding(
    ctx: CanvasRenderingContext2D,
    building: Building,
    map: L.Map,
    coords: L.Coords,
    nwPoint: L.Point,
    heightScale: number,
    isSelected: boolean,
  ) {
    const ring = building.polygon;
    if (ring.length < 3) return;

    // Isometric offset based on building height
    const offset = Math.max(building.height_m * heightScale, MIN_OFFSET_PX);
    const dx = ISO_DX * offset;
    const dy = ISO_DY * offset;

    // Project polygon points to pixel coordinates
    const basePoints: Array<{ x: number; y: number }> = [];
    const roofPoints: Array<{ x: number; y: number }> = [];

    for (const coord of ring) {
      const [lng, lat] = coord;
      const pt = map.project(L.latLng(lat, lng), coords.z);
      const px = pt.x - nwPoint.x;
      const py = pt.y - nwPoint.y;
      basePoints.push({ x: px, y: py });
      roofPoints.push({ x: px + dx, y: py + dy });
    }

    // Colors — selected buildings get blue tint
    const heightNorm = Math.min(building.height_m / 60, 1);

    let roofFill: string;
    let wallFill: string;
    let baseFill: string;
    let roofStroke: string;

    if (isSelected) {
      roofFill = 'rgba(59, 130, 246, 0.85)';   // blue-500
      wallFill = 'rgba(30, 64, 175, 0.8)';      // blue-800
      baseFill = 'rgba(96, 165, 250, 0.4)';     // blue-400
      roofStroke = 'rgba(29, 78, 216, 1)';       // blue-700
    } else {
      const baseGray = Math.round(180 - heightNorm * 80);
      const roofGray = Math.round(200 - heightNorm * 60);
      const wallGray = Math.round(140 - heightNorm * 60);
      roofFill = `rgba(${roofGray}, ${roofGray}, ${roofGray + 15}, 0.85)`;
      wallFill = `rgba(${wallGray}, ${wallGray}, ${wallGray + 10}, 0.8)`;
      baseFill = `rgba(${baseGray}, ${baseGray}, ${baseGray}, 0.4)`;
      roofStroke = 'rgba(80, 80, 80, 0.5)';
    }

    // 1. Draw walls (connecting base to roof edges)
    ctx.fillStyle = wallFill;
    for (let i = 0; i < basePoints.length - 1; i++) {
      const b1 = basePoints[i];
      const b2 = basePoints[i + 1];
      const r1 = roofPoints[i];
      const r2 = roofPoints[i + 1];
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(r2.x, r2.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Draw footprint (base)
    ctx.fillStyle = baseFill;
    ctx.strokeStyle = 'rgba(100, 100, 100, 0.3)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(basePoints[0].x, basePoints[0].y);
    for (let i = 1; i < basePoints.length; i++) {
      ctx.lineTo(basePoints[i].x, basePoints[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Draw roof (top face)
    ctx.fillStyle = roofFill;
    ctx.strokeStyle = roofStroke;
    ctx.lineWidth = isSelected ? 2.5 : 0.8;
    ctx.beginPath();
    ctx.moveTo(roofPoints[0].x, roofPoints[0].y);
    for (let i = 1; i < roofPoints.length; i++) {
      ctx.lineTo(roofPoints[i].x, roofPoints[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Selected: extra thick bright blue border on roof
    if (isSelected) {
      ctx.strokeStyle = '#2563eb'; // blue-600
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(roofPoints[0].x, roofPoints[0].y);
      for (let i = 1; i < roofPoints.length; i++) {
        ctx.lineTo(roofPoints[i].x, roofPoints[i].y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 5. Name/height label at high zoom
    if (coords.z >= 17) {
      const cx = roofPoints.reduce((s, p) => s + p.x, 0) / roofPoints.length;
      const cy = roofPoints.reduce((s, p) => s + p.y, 0) / roofPoints.length;

      const label = building.name
        ? `${building.name.slice(0, 18)} (${building.height_m}m)`
        : `${building.height_m}m`;

      // Background for readability
      ctx.font = 'bold 9px sans-serif';
      const textWidth = ctx.measureText(label).width;
      ctx.fillStyle = isSelected ? 'rgba(219, 234, 254, 0.9)' : 'rgba(255, 255, 255, 0.85)';
      ctx.fillRect(cx - textWidth / 2 - 2, cy - 6, textWidth + 4, 12);

      // Text
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isSelected ? '#1d4ed8' : '#374151';
      ctx.fillText(label, cx, cy);
    }
  }
}

/**
 * React component that renders buildings as a 2.5D canvas layer on the map.
 */
export function BuildingLayer() {
  const map = useMap();
  const layerRef = useRef<BuildingCanvasLayer | null>(null);
  const buildings = useBuildingStore((s) => s.buildings);
  const showBuildings = useBuildingStore((s) => s.showBuildings);
  const selectedBuildingId = useBuildingStore((s) => s.selectedBuildingId);
  const buildingsRef = useRef<Building[]>([]);
  buildingsRef.current = buildings;

  // Click handler: find building under click point
  const handleMapClick = useCallback(
    (e: L.LeafletMouseEvent) => {
      if (!useBuildingStore.getState().showBuildings) return;
      const blds = buildingsRef.current;
      if (blds.length === 0) return;

      const { lng, lat } = e.latlng;
      // Search in reverse so topmost (last rendered) building is picked first
      for (let i = blds.length - 1; i >= 0; i--) {
        if (pointInPolygon(lng, lat, blds[i].polygon)) {
          const clickedId = blds[i].id;
          const currentId = useBuildingStore.getState().selectedBuildingId;
          useBuildingStore.getState().setSelectedBuildingId(
            clickedId === currentId ? null : clickedId,
          );
          return;
        }
      }
    },
    [],
  );

  useEffect(() => {
    map.on('click', handleMapClick);
    return () => { map.off('click', handleMapClick); };
  }, [map, handleMapClick]);

  useEffect(() => {
    const canvasLayer = new BuildingCanvasLayer({ opacity: 1 });
    layerRef.current = canvasLayer;

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
      layerRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    if (!layerRef.current) return;

    if (showBuildings && buildings.length > 0) {
      if (!map.hasLayer(layerRef.current)) {
        layerRef.current.addTo(map);
      }
      layerRef.current.setData(buildings, selectedBuildingId);
    } else {
      if (map.hasLayer(layerRef.current)) {
        map.removeLayer(layerRef.current);
      }
    }
  }, [buildings, showBuildings, selectedBuildingId, map]);

  return null;
}
