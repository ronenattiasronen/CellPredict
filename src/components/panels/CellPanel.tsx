import { useState } from 'react';
import { useCellStore } from '../../stores/cellStore.js';
import { generateSampleCells } from '../../constants/sampleData.js';
import type { SampleSize } from '../../constants/sampleData.js';
import { AddCellForm } from './AddCellForm.js';
import { CSVImportModal } from './CSVImportModal.js';
import { Tooltip } from '../ui/Tooltip.js';
import { exportCellsCSV, downloadFile } from '../../services/exportService.js';
import type { Cell, Technology, NetworkOperator } from '../../models/types.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { formatCoordinate } from '../../utils/coordinateConverter.js';

const TECH_COLORS: Record<string, string> = {
  '2G': 'bg-red-500',
  '3G': 'bg-amber-500',
  '4G': 'bg-blue-500',
  '5G': 'bg-violet-500',
};

export function CellPanel() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [expandedCellId, setExpandedCellId] = useState<string | null>(null);
  const [editingCellId, setEditingCellId] = useState<string | null>(null);
  const {
    cells,
    filterTechnology,
    filterOperator,
    setFilterTechnology,
    setFilterOperator,
    setCells,
    clearCells,
    removeCell,
    filteredCells,
  } = useCellStore();

  const filtered = filteredCells();

  const handleCellClick = (cellId: string) => {
    if (expandedCellId === cellId) {
      // Collapse
      setExpandedCellId(null);
      setEditingCellId(null);
    } else {
      // Expand this cell, close any editing
      setExpandedCellId(cellId);
      setEditingCellId(null);
    }
  };

  const handleDelete = (cellId: string, cellName: string) => {
    if (window.confirm(`Delete cell "${cellName}"?`)) {
      removeCell(cellId);
      setExpandedCellId(null);
      setEditingCellId(null);
    }
  };

  const handleEditClose = () => {
    setEditingCellId(null);
    setExpandedCellId(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">
          Cells ({filtered.length}/{cells.length})
        </h3>
        <div className="flex gap-1">
          <Tooltip content="Add a new cell site manually">
            <button
              className="text-[10px] px-2 py-1 rounded bg-green-50 text-green-600 hover:bg-green-100"
              onClick={() => {
                setShowAddForm(!showAddForm);
                setShowImportModal(false);
                setExpandedCellId(null);
                setEditingCellId(null);
              }}
            >
              {showAddForm ? 'Cancel' : '+ Add'}
            </button>
          </Tooltip>
          <Tooltip content="Import cell sites from a CSV file">
            <button
              className="text-[10px] px-2 py-1 rounded bg-amber-50 text-amber-600 hover:bg-amber-100"
              onClick={() => { setShowImportModal(!showImportModal); setShowAddForm(false); }}
            >
              {showImportModal ? 'Cancel' : 'Import CSV'}
            </button>
          </Tooltip>
          <Tooltip content="Export all cells to a CSV file">
            <button
              className="text-[10px] px-2 py-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 disabled:opacity-40"
              disabled={cells.length === 0}
              onClick={() => {
                const csv = exportCellsCSV(cells);
                downloadFile(csv, `cellpredict-cells-${cells.length}.csv`, 'text/csv');
              }}
            >
              Export CSV
            </button>
          </Tooltip>
          <Tooltip content="Load sample cell data across Tel Aviv, Gaza, and West Bank (select size)">
            <select
              className="text-[10px] px-1 py-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 border-0 cursor-pointer"
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  const newCells = generateSampleCells(e.target.value as SampleSize);
                  setCells(newCells);
                  // Auto-fit map to show all loaded cells
                  if (newCells.length > 0) {
                    const lats = newCells.map((c) => c.latitude);
                    const lngs = newCells.map((c) => c.longitude);
                    useMapInteractionStore.getState().setPendingFitBounds([
                      [Math.min(...lats), Math.min(...lngs)],
                      [Math.max(...lats), Math.max(...lngs)],
                    ]);
                  }
                  e.target.value = '';
                }
              }}
            >
              <option value="" disabled>Load Sample</option>
              <option value="small">Small (10)</option>
              <option value="medium">Medium (~100)</option>
              <option value="large">Large (~400)</option>
            </select>
          </Tooltip>
          <Tooltip content="Remove all cells from the workspace">
            <button
              className="text-[10px] px-2 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100"
              onClick={clearCells}
            >
              Clear
            </button>
          </Tooltip>
        </div>
      </div>

      {showAddForm && <AddCellForm onClose={() => setShowAddForm(false)} />}
      {showImportModal && <CSVImportModal onClose={() => setShowImportModal(false)} />}

      {/* Filters */}
      <div className="flex gap-2">
        <Tooltip content="Filter cell list by technology generation">
          <select
            className="text-xs border border-slate-200 rounded px-2 py-1 flex-1"
            value={filterTechnology}
            onChange={(e) =>
              setFilterTechnology(e.target.value as Technology | 'all')
            }
          >
            <option value="all">All Tech</option>
            <option value="2G">2G</option>
            <option value="3G">3G</option>
            <option value="4G">4G</option>
          </select>
        </Tooltip>
        <Tooltip content="Filter cell list by network operator">
          <select
            className="text-xs border border-slate-200 rounded px-2 py-1 flex-1"
            value={filterOperator}
            onChange={(e) =>
              setFilterOperator(e.target.value as NetworkOperator | 'all')
            }
          >
            <option value="all">All Operators</option>
            <option value="Cellcom">Cellcom</option>
            <option value="Partner">Partner</option>
            <option value="Pelephone">Pelephone</option>
          </select>
        </Tooltip>
      </div>

      {/* Cell list */}
      <div className="space-y-1">
        {filtered.map((cell) => {
          const isExpanded = expandedCellId === cell.cell_id;
          const isEditing = editingCellId === cell.cell_id;

          return (
            <div
              key={cell.cell_id}
              className={`rounded border transition-colors ${
                isExpanded
                  ? 'border-blue-300 bg-blue-50/30'
                  : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {/* Summary row — always visible */}
              <div
                className="p-2 cursor-pointer"
                onClick={() => handleCellClick(cell.cell_id)}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${TECH_COLORS[cell.technology] ?? 'bg-gray-400'}`}
                  />
                  <span className="text-xs font-medium text-slate-700 flex-1 truncate">
                    {cell.name}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {cell.frequency_mhz} MHz
                  </span>
                  {/* Chevron */}
                  <svg
                    className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 pl-4">
                  {cell.network} · {cell.technology} · {cell.antenna_height_m}m ·{' '}
                  {cell.sectors.length}S
                </div>
              </div>

              {/* Expanded section */}
              {isExpanded && (
                <div className="border-t border-blue-200 px-2 pb-2">
                  {isEditing ? (
                    /* Edit form */
                    <div className="pt-2">
                      <AddCellForm
                        editCell={cell}
                        onClose={handleEditClose}
                      />
                    </div>
                  ) : (
                    /* Read-only details */
                    <CellDetails
                      cell={cell}
                      onEdit={() => setEditingCellId(cell.cell_id)}
                      onDelete={() => handleDelete(cell.cell_id, cell.name)}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-4">
            No cells to display. Load sample data or import CSV.
          </p>
        )}
      </div>
    </div>
  );
}

/** Read-only expanded details view for a cell */
function CellDetails({
  cell,
  onEdit,
  onDelete,
}: {
  cell: Cell;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const showQhyst = cell.technology !== '2G';
  const coordinateFormat = useUISettingsStore((s) => s.coordinateFormat);

  return (
    <div className="pt-2 space-y-2">
      {/* Location */}
      <DetailSection title="Location">
        <DetailRow label="Coordinates" value={formatCoordinate(cell.latitude, cell.longitude, coordinateFormat)} />
        {cell.elevation_m !== undefined && (
          <DetailRow label="Elevation (ASL)" value={`${cell.elevation_m} m`} />
        )}
      </DetailSection>

      {/* RF Parameters */}
      <DetailSection title="RF Parameters">
        <DetailRow label="Frequency" value={`${cell.frequency_mhz} MHz`} />
        <DetailRow label="TX Power" value={`${cell.tx_power_dbm} dBm`} />
        <DetailRow label="Antenna Gain" value={`${cell.antenna_gain_dbi} dBi`} />
        <DetailRow label="Antenna Height" value={`${cell.antenna_height_m} m`} />
      </DetailSection>

      {/* Tilt */}
      <DetailSection title="Tilt">
        <DetailRow label="Mechanical" value={`${cell.mechanical_tilt}°`} />
        <DetailRow label="Electrical" value={`${cell.electrical_tilt}°`} />
      </DetailSection>

      {/* Reselection */}
      <DetailSection title="Reselection">
        {showQhyst && <DetailRow label="Qhyst" value={`${cell.qhyst_db} dB`} />}
        <DetailRow label="Qrxlevmin" value={`${cell.qrxlevmin_dbm} dBm`} />
      </DetailSection>

      {/* Sectors */}
      <DetailSection title={`Sectors (${cell.sectors.length})`}>
        <div className="text-[10px] text-slate-500">
          {cell.sectors.map((s) => `${s.azimuth_deg}°`).join(', ')}
          {cell.sectors.length > 0 && (
            <span className="text-slate-400 ml-1">
              (BW: {cell.sectors[0].beamwidth_deg}°)
            </span>
          )}
        </div>
      </DetailSection>

      {/* Action buttons */}
      <div className="flex gap-1 pt-1">
        <button
          className="flex-1 px-2 py-1 rounded text-[10px] font-medium bg-blue-50 text-blue-600 hover:bg-blue-100"
          onClick={onEdit}
        >
          Edit
        </button>
        <button
          className="flex-1 px-2 py-1 rounded text-[10px] font-medium bg-red-50 text-red-600 hover:bg-red-100"
          onClick={onDelete}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider mb-0.5">
        {title}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
        {children}
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[10px]">
      <span className="text-slate-400">{label}</span>
      <span className="text-slate-700 font-medium">{value}</span>
    </div>
  );
}
