import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useCellStore } from '../../stores/cellStore.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { useShallow } from 'zustand/react/shallow';
import type { Cell } from '../../models/types.js';

// Color coding by technology
const TECH_COLORS: Record<string, string> = {
  '2G': '#ef4444', // red
  '3G': '#f59e0b', // amber
  '4G': '#3b82f6', // blue
  '5G': '#8b5cf6', // violet
};

function createCellIcon(technology: string): L.DivIcon {
  const color = TECH_COLORS[technology] ?? '#6b7280';
  return L.divIcon({
    className: 'cell-marker',
    html: `<div style="
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: ${color};
      border: 2px solid white;
      box-shadow: 0 1px 4px rgba(0,0,0,0.4);
    "></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    popupAnchor: [0, -10],
  });
}

function CellPopup({ cell }: { cell: Cell }) {
  return (
    <div className="text-xs min-w-48">
      <div className="font-bold text-sm mb-1">{cell.name}</div>
      <table className="w-full">
        <tbody>
          <tr>
            <td className="text-slate-500 pr-2">ID</td>
            <td>{cell.cell_id}</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Network</td>
            <td>{cell.network}</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Technology</td>
            <td>
              <span
                className="px-1.5 py-0.5 rounded text-white text-[10px] font-bold"
                style={{
                  backgroundColor: TECH_COLORS[cell.technology] ?? '#6b7280',
                }}
              >
                {cell.technology}
              </span>
            </td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Frequency</td>
            <td>{cell.frequency_mhz} MHz</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Height</td>
            <td>{cell.antenna_height_m} m</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Tx Power</td>
            <td>{cell.tx_power_dbm} dBm</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Gain</td>
            <td>{cell.antenna_gain_dbi} dBi</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Sectors</td>
            <td>{cell.sectors.length}</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-2">Qhyst</td>
            <td>{cell.qhyst_db} dB</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function CellMarkers() {
  const filteredCells = useCellStore(useShallow((s) => s.filteredCells()));
  const showLabels = useUISettingsStore((s) => s.showCellLabels);

  return (
    <>
      {filteredCells.map((cell) => (
        <Marker
          key={cell.cell_id}
          position={[cell.latitude, cell.longitude]}
          icon={createCellIcon(cell.technology)}
        >
          <Popup>
            <CellPopup cell={cell} />
          </Popup>
          {showLabels && (
            <Popup>
              <CellPopup cell={cell} />
            </Popup>
          )}
        </Marker>
      ))}
    </>
  );
}
