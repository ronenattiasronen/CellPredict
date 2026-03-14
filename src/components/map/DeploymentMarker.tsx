import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { formatCoordinate } from '../../utils/coordinateConverter.js';

const deploymentIcon = L.divIcon({
  className: 'deployment-marker',
  html: `<div style="
    width: 22px;
    height: 22px;
    border-radius: 4px;
    background: #16a34a;
    border: 3px solid white;
    box-shadow: 0 2px 6px rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
  ">
    <div style="
      width: 8px;
      height: 8px;
      border: 2px solid white;
      border-radius: 50%;
    "></div>
  </div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export function DeploymentMarker() {
  const deploymentPoint = useMapInteractionStore((s) => s.deploymentPoint);
  const coordFormat = useUISettingsStore((s) => s.coordinateFormat);

  if (!deploymentPoint) return null;

  const formattedCoords = formatCoordinate(deploymentPoint.lat, deploymentPoint.lng, coordFormat);

  return (
    <Marker
      position={[deploymentPoint.lat, deploymentPoint.lng]}
      icon={deploymentIcon}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const latlng = e.target.getLatLng();
          useMapInteractionStore
            .getState()
            .setDeploymentPoint({ lat: latlng.lat, lng: latlng.lng });
        },
      }}
    >
      <Popup>
        <div className="text-xs">
          <div className="font-bold text-green-600 mb-1">Deployment Position</div>
          <div className="font-mono text-[10px] text-slate-600">{formattedCoords}</div>
        </div>
      </Popup>
    </Marker>
  );
}
