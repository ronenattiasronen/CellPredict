import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';

const targetIcon = L.divIcon({
  className: 'target-marker',
  html: `<div style="
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #dc2626;
    border: 3px solid white;
    box-shadow: 0 2px 6px rgba(0,0,0,0.5);
    position: relative;
  ">
    <div style="
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: white;
    "></div>
  </div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

export function TargetMarker() {
  const targetPoint = useMapInteractionStore((s) => s.targetPoint);

  if (!targetPoint) return null;

  return (
    <Marker
      position={[targetPoint.lat, targetPoint.lng]}
      icon={targetIcon}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const latlng = e.target.getLatLng();
          useMapInteractionStore
            .getState()
            .setTargetPoint({ lat: latlng.lat, lng: latlng.lng });
        },
      }}
    >
      <Popup>
        <div className="text-xs">
          <div className="font-bold text-red-600 mb-1">Target Point</div>
          <div>Lat: {targetPoint.lat.toFixed(6)}</div>
          <div>Lng: {targetPoint.lng.toFixed(6)}</div>
        </div>
      </Popup>
    </Marker>
  );
}
