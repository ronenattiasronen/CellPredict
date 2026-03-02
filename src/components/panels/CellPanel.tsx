import { useState } from 'react';
import { useCellStore } from '../../stores/cellStore.js';
import { generateSampleCells } from '../../constants/sampleData.js';
import type { SampleSize } from '../../constants/sampleData.js';
import { AddCellForm } from './AddCellForm.js';
import { CSVImportModal } from './CSVImportModal.js';
import { Tooltip } from '../ui/Tooltip.js';
import { exportCellsCSV, downloadFile } from '../../services/exportService.js';
import type { Technology, NetworkOperator } from '../../models/types.js';

const TECH_COLORS: Record<string, string> = {
  '2G': 'bg-red-500',
  '3G': 'bg-amber-500',
  '4G': 'bg-blue-500',
  '5G': 'bg-violet-500',
};

export function CellPanel() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const {
    cells,
    filterTechnology,
    filterOperator,
    setFilterTechnology,
    setFilterOperator,
    setCells,
    clearCells,
    filteredCells,
  } = useCellStore();

  const filtered = filteredCells();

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
              onClick={() => { setShowAddForm(!showAddForm); setShowImportModal(false); }}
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
          <Tooltip content="Load sample Tel Aviv cell data (select size)">
            <select
              className="text-[10px] px-1 py-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 border-0 cursor-pointer"
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  setCells(generateSampleCells(e.target.value as SampleSize));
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
        {filtered.map((cell) => (
          <div
            key={cell.cell_id}
            className="p-2 rounded border border-slate-100 hover:border-slate-300 hover:bg-slate-50 cursor-pointer transition-colors"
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
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 pl-4">
              {cell.network} · {cell.technology} · {cell.antenna_height_m}m ·{' '}
              {cell.sectors.length}S
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-4">
            No cells to display. Load sample data or import CSV.
          </p>
        )}
      </div>
    </div>
  );
}
