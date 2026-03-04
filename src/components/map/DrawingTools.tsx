import { useEffect, useRef, useCallback } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import type { GeoPolygon } from '../../models/types.js';

/**
 * Custom polygon drawing tool using Leaflet's basic API.
 * When isDrawing is true, clicks add vertices; double-click closes the polygon.
 */
export function DrawingTools() {
  const map = useMap();
  const { isDrawing, setIsDrawing, polygon, setPolygon } =
    useMapInteractionStore();

  const verticesRef = useRef<L.LatLng[]>([]);
  const polylineRef = useRef<L.Polyline | null>(null);
  const markersRef = useRef<L.CircleMarker[]>([]);
  const polygonLayerRef = useRef<L.Polygon | null>(null);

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

  // Draw the saved polygon
  useEffect(() => {
    if (polygonLayerRef.current) {
      map.removeLayer(polygonLayerRef.current);
      polygonLayerRef.current = null;
    }

    if (polygon) {
      const coords = polygon.coordinates[0].map(
        ([lng, lat]) => L.latLng(lat, lng),
      );
      const layer = L.polygon(coords, {
        color: '#3b82f6',
        weight: 2,
        fillColor: '#3b82f6',
        fillOpacity: 0.1,
        dashArray: '5, 5',
        interactive: true,
      });
      layer.on('click', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e as unknown as Event);
        const popup = L.popup({ closeButton: false, className: 'polygon-delete-popup' })
          .setLatLng(e.latlng)
          .setContent(
            '<button id="cp-delete-polygon" style="padding:4px 12px;font-size:12px;background:#ef4444;color:white;border:none;border-radius:4px;cursor:pointer;">Delete Polygon</button>',
          )
          .openOn(map);
        // Attach click handler after popup opens
        setTimeout(() => {
          const btn = document.getElementById('cp-delete-polygon');
          if (btn) {
            btn.addEventListener('click', () => {
              setPolygon(null);
              map.closePopup(popup);
            });
          }
        }, 0);
      });
      layer.addTo(map);
      polygonLayerRef.current = layer;
    }

    return () => {
      if (polygonLayerRef.current) {
        map.removeLayer(polygonLayerRef.current);
        polygonLayerRef.current = null;
      }
    };
  }, [polygon, map]);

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
      }).addTo(map);
    }

    function onDblClick(e: L.LeafletMouseEvent) {
      L.DomEvent.stopPropagation(e as unknown as Event);
      L.DomEvent.preventDefault(e as unknown as Event);

      if (verticesRef.current.length < 3) return;

      // Close the polygon
      const coords: number[][] = verticesRef.current.map((ll) => [
        ll.lng,
        ll.lat,
      ]);
      // Close the ring
      coords.push(coords[0]);

      const geoPolygon: GeoPolygon = { coordinates: [coords] };
      setPolygon(geoPolygon);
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
  }, [isDrawing, map, setPolygon, setIsDrawing, cleanup]);

  return null;
}
