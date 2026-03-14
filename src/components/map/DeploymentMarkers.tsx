import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { formatCoordinate } from '../../utils/coordinateConverter.js';
import { CoordinateEditor } from '../panels/CoordinateEditor.js';
import type { DeploymentPoint } from '../../models/types.js';

function createDeploymentIcon(label: string, isActive: boolean): L.DivIcon {
  const size = isActive ? 24 : 18;
  const bgColor = isActive ? '#16a34a' : 'transparent';
  const borderColor = isActive ? 'white' : '#16a34a';
  const borderWidth = isActive ? 3 : 2;
  const textColor = isActive ? 'white' : '#16a34a';
  const fontSize = isActive ? 10 : 8;
  const shadow = isActive
    ? '0 2px 6px rgba(0,0,0,0.5)'
    : '0 1px 3px rgba(0,0,0,0.3)';

  return L.divIcon({
    className: 'deployment-marker',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border-radius: 4px;
      background: ${bgColor};
      border: ${borderWidth}px solid ${borderColor};
      box-shadow: ${shadow};
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: ${fontSize}px;
      font-weight: bold;
      color: ${textColor};
      font-family: sans-serif;
      cursor: pointer;
    ">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function SingleDeploymentMarker({
  dp,
  isActive,
}: {
  dp: DeploymentPoint;
  isActive: boolean;
}) {
  const icon = createDeploymentIcon(dp.label, isActive);
  const coordFormat = useUISettingsStore((s) => s.coordinateFormat);
  const formattedCoords = formatCoordinate(dp.lat, dp.lng, coordFormat);

  return (
    <Marker
      position={[dp.lat, dp.lng]}
      icon={icon}
      draggable={true}
      eventHandlers={{
        click: () => {
          useMapInteractionStore.getState().setActiveDeploymentId(dp.id);
        },
        dragend: (e) => {
          const latlng = e.target.getLatLng();
          useMapInteractionStore
            .getState()
            .updateDeploymentPoint(dp.id, {
              lat: latlng.lat,
              lng: latlng.lng,
            });
        },
      }}
    >
      <Popup>
        <div className="text-xs">
          <div className="font-bold text-green-600 mb-1">
            {dp.label}
            {isActive ? ' (active)' : ''}
          </div>
          <div className="font-mono text-[10px] text-slate-600 mb-1">{formattedCoords}</div>
          <CoordinateEditor
            lat={dp.lat}
            lng={dp.lng}
            onUpdate={(lat, lng) => {
              useMapInteractionStore
                .getState()
                .updateDeploymentPoint(dp.id, { lat, lng });
            }}
            label="Deploy"
          />
          <button
            className="mt-1 text-red-500 hover:text-red-700 text-[10px] underline"
            onClick={(e) => {
              e.stopPropagation();
              useMapInteractionStore
                .getState()
                .removeDeploymentPoint(dp.id);
            }}
          >
            Delete
          </button>
        </div>
      </Popup>
    </Marker>
  );
}

export function DeploymentMarkers() {
  const deploymentPoints = useMapInteractionStore((s) => s.deploymentPoints);
  const activeDeploymentId = useMapInteractionStore((s) => s.activeDeploymentId);

  if (deploymentPoints.length === 0) return null;

  const visiblePoints = deploymentPoints.filter((d) => d.visible !== false);

  return (
    <>
      {visiblePoints.map((dp) => (
        <SingleDeploymentMarker
          key={dp.id}
          dp={dp}
          isActive={dp.id === activeDeploymentId}
        />
      ))}
    </>
  );
}
