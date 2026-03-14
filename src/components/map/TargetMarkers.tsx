import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { formatCoordinate } from '../../utils/coordinateConverter.js';
import { CoordinateEditor } from '../panels/CoordinateEditor.js';
import type { TargetPoint } from '../../models/types.js';

function createTargetIcon(label: string, isActive: boolean): L.DivIcon {
  const size = isActive ? 24 : 18;
  const bgColor = isActive ? '#dc2626' : 'transparent';
  const borderColor = isActive ? 'white' : '#dc2626';
  const borderWidth = isActive ? 3 : 2;
  const textColor = isActive ? 'white' : '#dc2626';
  const fontSize = isActive ? 10 : 8;
  const shadow = isActive
    ? '0 2px 6px rgba(0,0,0,0.5)'
    : '0 1px 3px rgba(0,0,0,0.3)';

  return L.divIcon({
    className: 'target-marker',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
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

function SingleTargetMarker({
  target,
  isActive,
}: {
  target: TargetPoint;
  isActive: boolean;
}) {
  const icon = createTargetIcon(target.label, isActive);
  const coordFormat = useUISettingsStore((s) => s.coordinateFormat);
  const formattedCoords = formatCoordinate(target.lat, target.lng, coordFormat);

  return (
    <Marker
      position={[target.lat, target.lng]}
      icon={icon}
      draggable={true}
      eventHandlers={{
        click: () => {
          useMapInteractionStore.getState().setActiveTargetId(target.id);
        },
        dragend: (e) => {
          const latlng = e.target.getLatLng();
          useMapInteractionStore
            .getState()
            .updateTargetPoint(target.id, {
              lat: latlng.lat,
              lng: latlng.lng,
            });
        },
      }}
    >
      <Popup>
        <div className="text-xs">
          <div className="font-bold text-red-600 mb-1">
            {target.label}
            {isActive ? ' (active)' : ''}
          </div>
          <div className="font-mono text-[10px] text-slate-600 mb-1">{formattedCoords}</div>
          <CoordinateEditor
            lat={target.lat}
            lng={target.lng}
            onUpdate={(lat, lng) => {
              useMapInteractionStore
                .getState()
                .updateTargetPoint(target.id, { lat, lng });
            }}
            label="Target"
          />
          <button
            className="mt-1 text-red-500 hover:text-red-700 text-[10px] underline"
            onClick={(e) => {
              e.stopPropagation();
              useMapInteractionStore
                .getState()
                .removeTargetPoint(target.id);
            }}
          >
            Delete
          </button>
        </div>
      </Popup>
    </Marker>
  );
}

export function TargetMarkers() {
  const targetPoints = useMapInteractionStore((s) => s.targetPoints);
  const activeTargetId = useMapInteractionStore((s) => s.activeTargetId);

  if (targetPoints.length === 0) return null;

  const visibleTargets = targetPoints.filter((t) => t.visible !== false);

  return (
    <>
      {visibleTargets.map((target) => (
        <SingleTargetMarker
          key={target.id}
          target={target}
          isActive={target.id === activeTargetId}
        />
      ))}
    </>
  );
}
