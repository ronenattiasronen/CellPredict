import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useBuildingStore } from '../../stores/buildingStore.js';
import type { Building } from '../../models/types.js';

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
 */
class BuildingCanvasLayer extends L.GridLayer {
  private buildings: Building[] = [];

  setData(buildings: Building[]) {
    this.buildings = buildings;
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
    const sePoint = nwPoint.add(tileSize);
    const nw = map.unproject(nwPoint, coords.z);
    const se = map.unproject(sePoint, coords.z);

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

    // Filter buildings in this tile's bounds
    for (const building of this.buildings) {
      // Quick bounds check using first coordinate
      if (building.polygon.length < 3) continue;
      const [lng0, lat0] = building.polygon[0];
      if (!tileBounds.contains(L.latLng(lat0, lng0))) continue;

      this.drawBuilding(ctx, building, map, coords, nwPoint, heightScale);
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

    // Color based on height
    const heightNorm = Math.min(building.height_m / 60, 1); // Normalize 0-60m
    const baseGray = Math.round(180 - heightNorm * 80); // 180 (low) → 100 (tall)
    const roofGray = Math.round(200 - heightNorm * 60); // 200 (low) → 140 (tall)
    const wallGray = Math.round(140 - heightNorm * 60); // 140 (low) → 80 (tall)

    // 1. Draw walls (connecting base to roof edges)
    ctx.fillStyle = `rgba(${wallGray}, ${wallGray}, ${wallGray + 10}, 0.8)`;
    for (let i = 0; i < basePoints.length - 1; i++) {
      const b1 = basePoints[i];
      const b2 = basePoints[i + 1];
      const r1 = roofPoints[i];
      const r2 = roofPoints[i + 1];

      // Only draw walls on the "visible" side (facing the light)
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(r2.x, r2.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Draw footprint (base)
    ctx.fillStyle = `rgba(${baseGray}, ${baseGray}, ${baseGray}, 0.4)`;
    ctx.strokeStyle = `rgba(100, 100, 100, 0.3)`;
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
    ctx.fillStyle = `rgba(${roofGray}, ${roofGray}, ${roofGray + 15}, 0.85)`;
    ctx.strokeStyle = `rgba(80, 80, 80, 0.5)`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(roofPoints[0].x, roofPoints[0].y);
    for (let i = 1; i < roofPoints.length; i++) {
      ctx.lineTo(roofPoints[i].x, roofPoints[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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
      layerRef.current.setData(buildings);
    } else {
      if (map.hasLayer(layerRef.current)) {
        map.removeLayer(layerRef.current);
      }
    }
  }, [buildings, showBuildings, map]);

  return null;
}
