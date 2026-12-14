import { useEffect, useRef, useCallback } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import type { GeoPolygon } from '../../models/types.js';

/**
 * Custom polygon drawing tool using Leaflet's basic API.
 * When isDrawing is true, clicks add vertices; double-click closes the polygon.
 * Renders all polygons from the store — active polygon is solid, inactive are dashed.
 */
export function DrawingTools() {
  const map = useMap();
  const { isDrawing, setIsDrawing, polygons, activePolygonId, addPolygon, setActivePolygonId } =
    useMapInteractionStore();

  const verticesRef = useRef<L.LatLng[]>([]);
  const polylineRef = useRef<L.Polyline | null>(null);
  const markersRef = useRef<L.CircleMarker[]>([]);
  const polygonLayersRef = useRef<Map<string, L.Polygon>>(new Map());

  const cleanup = useCallback(() => {
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }
    for (const m of markersRef.current) {
      map.removeLayer(m);
    }
    markersRef.current = [];
    verticesRef.current = [];
  }, [map]);

  // Draw all polygons from the store
  useEffect(() => {
    // Remove old polygon layers
    for (const [, layer] of polygonLayersRef.current) {
      map.removeLayer(layer);
    }
    polygonLayersRef.current.clear();

    // Render each visible polygon
    for (const np of polygons.filter((p) => p.visible)) {
      const coords = np.polygon.coordinates[0].map(
        ([lng, lat]) => L.latLng(lat, lng),
      );
      const isActive = np.id === activePolygonId;
      const layer = L.polygon(coords, {
        color: np.color,
        weight: 2,
        fillColor: np.color,
        fillOpacity: isActive ? 0.1 : 0.05,
        dashArray: isActive ? undefined : '5, 5',
      });

      // Click on polygon to set it as active
      // Do NOT stopPropagation — let click bubble to MapClickHandler
      // so grid point selection works on heatmaps inside polygons
      layer.on('click', () => {
        setActivePolygonId(np.id);
      });

      layer.addTo(map);
      polygonLayersRef.current.set(np.id, layer);
    }

    return () => {
      for (const [, layer] of polygonLayersRef.current) {
        map.removeLayer(layer);
      }
      polygonLayersRef.current.clear();
    };
  }, [polygons, activePolygonId, map, setActivePolygonId]);

  // Drawing interaction
  useEffect(() => {
    if (!isDrawing) {
      cleanup();
      return;
    }

    // Change cursor
    map.getContainer().style.cursor = 'crosshair';

    function onMapClick(e: L.LeafletMouseEvent) {
      const latlng = e.latlng;
      verticesRef.current.push(latlng);

      // Add vertex marker
      const marker = L.circleMarker(latlng, {
        radius: 5,
        color: '#3b82f6',
        fillColor: '#3b82f6',
        fillOpacity: 1,
        weight: 2,
        // Non-interactive so the 2nd click of a double-click reaches the map.
        // Otherwise it lands on the vertex just added under the cursor, the two
        // clicks have different targets, and Chrome never fires 'dblclick'.
        interactive: false,
      }).addTo(map);
      markersRef.current.push(marker);

      // Update polyline
      if (polylineRef.current) {
        map.removeLayer(polylineRef.current);
      }
      polylineRef.current = L.polyline(verticesRef.current, {
        color: '#3b82f6',
        weight: 2,
        dashArray: '5, 5',
        interactive: false, // same reason as the vertex markers above
      }).addTo(map);
    }

    function onDblClick(e: L.LeafletMouseEvent) {
      L.DomEvent.stopPropagation(e as unknown as Event);
      L.DomEvent.preventDefault(e as unknown as Event);

      // Both clicks of the double-click also fired 'click' and added a vertex at
      // the same spot, so drop consecutive duplicates before counting corners.
      const vertices = verticesRef.current.filter((ll, i, all) => i === 0 || !ll.equals(all[i - 1]));
      if (vertices.length < 3) return;

      // Close the polygon
      const coords: number[][] = vertices.map((ll) => [
        ll.lng,
        ll.lat,
      ]);
      // Close the ring
      coords.push(coords[0]);

      const geoPolygon: GeoPolygon = { coordinates: [coords] };
      addPolygon(geoPolygon);
      setIsDrawing(false);

      cleanup();
      map.getContainer().style.cursor = '';
    }

    map.on('click', onMapClick);
    map.on('dblclick', onDblClick);

    // Disable double-click zoom while drawing
    map.doubleClickZoom.disable();

    return () => {
      map.off('click', onMapClick);
      map.off('dblclick', onDblClick);
      map.doubleClickZoom.enable();
      map.getContainer().style.cursor = '';
      cleanup();
    };
  }, [isDrawing, map, addPolygon, setIsDrawing, cleanup]);

  return null;
}
