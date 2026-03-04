import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useCellStore } from '../../stores/cellStore.js';
import { useShallow } from 'zustand/react/shallow';
import type { Cell, Sector } from '../../models/types.js';

// Color coding by technology (with transparency)
const TECH_FAN_COLORS: Record<string, string> = {
  '2G': 'rgba(239, 68, 68, 0.15)',
  '3G': 'rgba(245, 158, 11, 0.15)',
  '4G': 'rgba(59, 130, 246, 0.15)',
  '5G': 'rgba(139, 92, 246, 0.15)',
};

const TECH_BORDER_COLORS: Record<string, string> = {
  '2G': 'rgba(239, 68, 68, 0.5)',
  '3G': 'rgba(245, 158, 11, 0.5)',
  '4G': 'rgba(59, 130, 246, 0.5)',
  '5G': 'rgba(139, 92, 246, 0.5)',
};

function createSectorPolygon(
  cell: Cell,
  sector: Sector,
  radiusMeters: number = 300,
): L.LatLng[] {
  const center = L.latLng(cell.latitude, cell.longitude);

  // For omni (360°), draw a circle
  if (sector.beamwidth_deg >= 360) {
    const points: L.LatLng[] = [];
    for (let angle = 0; angle < 360; angle += 10) {
      const rad = (angle * Math.PI) / 180;
      const dlat = (radiusMeters * Math.cos(rad)) / 111320;
      const dlng =
        (radiusMeters * Math.sin(rad)) /
        (111320 * Math.cos((cell.latitude * Math.PI) / 180));
      points.push(L.latLng(cell.latitude + dlat, cell.longitude + dlng));
    }
    return points;
  }

  // For directional sectors, draw a fan shape
  const halfBeam = sector.beamwidth_deg / 2;
  const startAngle = sector.azimuth_deg - halfBeam;
  const endAngle = sector.azimuth_deg + halfBeam;

  const points: L.LatLng[] = [center];
  const step = 5;
  for (let angle = startAngle; angle <= endAngle; angle += step) {
    // Convert from compass bearing to math angle
    const rad = ((90 - angle) * Math.PI) / 180;
    const dlat = (radiusMeters * Math.sin(rad)) / 111320;
    const dlng =
      (radiusMeters * Math.cos(rad)) /
      (111320 * Math.cos((cell.latitude * Math.PI) / 180));
    points.push(L.latLng(cell.latitude + dlat, cell.longitude + dlng));
  }
  points.push(center);
  return points;
}

export function SectorFans() {
  const map = useMap();
  const filteredCells = useCellStore(useShallow((s) => s.filteredCells()));

  useEffect(() => {
    const layers: L.Polygon[] = [];

    for (const cell of filteredCells) {
      for (const sector of cell.sectors) {
        const points = createSectorPolygon(cell, sector);
        const polygon = L.polygon(points, {
          fillColor: TECH_FAN_COLORS[cell.technology] ?? 'rgba(107,114,128,0.15)',
          fillOpacity: 1,
          color: TECH_BORDER_COLORS[cell.technology] ?? 'rgba(107,114,128,0.5)',
          weight: 1,
          interactive: false,
        });
        polygon.addTo(map);
        layers.push(polygon);
      }
    }

    return () => {
      for (const layer of layers) {
        map.removeLayer(layer);
      }
    };
  }, [map, filteredCells]);

  return null;
}
