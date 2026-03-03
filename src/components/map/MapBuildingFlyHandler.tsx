import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { useBuildingStore } from '../../stores/buildingStore.js';

/**
 * Watches the selectedBuildingId in buildingStore.
 * When a building is selected, flies the map to its centroid.
 */
export function MapBuildingFlyHandler() {
  const map = useMap();
  const selectedBuildingId = useBuildingStore((s) => s.selectedBuildingId);
  const buildings = useBuildingStore((s) => s.buildings);
  const prevId = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedBuildingId || selectedBuildingId === prevId.current) {
      prevId.current = selectedBuildingId;
      return;
    }
    prevId.current = selectedBuildingId;

    const building = buildings.find((b) => b.id === selectedBuildingId);
    if (!building || building.polygon.length === 0) return;

    // Compute centroid from polygon coordinates [lng, lat]
    let sumLat = 0;
    let sumLng = 0;
    for (const [lng, lat] of building.polygon) {
      sumLat += lat;
      sumLng += lng;
    }
    const n = building.polygon.length;
    const centroidLat = sumLat / n;
    const centroidLng = sumLng / n;

    // Fly to centroid, zoom in to at least 17 to see building label
    map.flyTo(
      [centroidLat, centroidLng],
      Math.max(map.getZoom(), 17),
      { duration: 0.5 },
    );
  }, [selectedBuildingId, buildings, map]);

  return null;
}
