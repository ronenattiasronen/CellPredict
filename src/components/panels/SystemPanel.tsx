import { useState } from 'react';
import { useSystemStore } from '../../stores/systemStore.js';
import { SAMPLE_SYSTEMS } from '../../constants/sampleData.js';
import { SystemForm } from './SystemForm.js';
import { Tooltip } from '../ui/Tooltip.js';

export function SystemPanel() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSystemId, setEditingSystemId] = useState<string | null>(null);
  const { systems, selectedSystemId, setSystems, selectSystem, clearSystems } =
    useSystemStore();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">
          Systems ({systems.length})
        </h3>
        <div className="flex gap-1">
          <Tooltip content="Add a new CSS system profile">
            <button
              className="text-[10px] px-2 py-1 rounded bg-green-50 text-green-600 hover:bg-green-100"
              onClick={() => {
                setShowAddForm(!showAddForm);
                setEditingSystemId(null);
              }}
            >
              {showAddForm ? 'Cancel' : '+ Add'}
            </button>
          </Tooltip>
          <Tooltip content="Load sample CSS system profiles">
            <button
              className="text-[10px] px-2 py-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100"
              onClick={() => setSystems(SAMPLE_SYSTEMS)}
            >
              Load Sample
            </button>
          </Tooltip>
          <Tooltip content="Remove all system profiles">
            <button
              className="text-[10px] px-2 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100"
              onClick={clearSystems}
            >
              Clear
            </button>
          </Tooltip>
        </div>
      </div>

      {showAddForm && (
        <SystemForm onClose={() => setShowAddForm(false)} />
      )}

      <div className="space-y-1">
        {systems.map((sys) => {
          const isEditing = editingSystemId === sys.system_id;

          if (isEditing) {
            return (
              <SystemForm
                key={`edit-${sys.system_id}`}
                editSystem={sys}
                onClose={() => setEditingSystemId(null)}
              />
            );
          }

          return (
            <div
              key={sys.system_id}
              className={`p-2 rounded border cursor-pointer transition-colors
                ${
                  selectedSystemId === sys.system_id
                    ? 'border-green-400 bg-green-50'
                    : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                }`}
              onClick={() =>
                selectSystem(
                  selectedSystemId === sys.system_id ? null : sys.system_id,
                )
              }
            >
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-sm bg-green-500" />
                <span className="text-xs font-medium text-slate-700 flex-1 truncate">
                  {sys.name}
                </span>
                <Tooltip content="Edit system profile">
                  <button
                    className="text-[10px] px-1 py-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingSystemId(sys.system_id);
                      setShowAddForm(false);
                    }}
                    aria-label={`Edit ${sys.name}`}
                  >
                    &#9998;
                  </button>
                </Tooltip>
                <span className="text-[10px] text-slate-400">
                  {sys.technology}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 pl-4">
                {sys.tx_power_dbm} dBm &middot; {sys.frequency_mhz} MHz &middot;{' '}
                {sys.antenna_height_m}m &middot; {sys.beamwidth_deg}&deg;
              </div>
            </div>
          );
        })}
        {systems.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-4">
            No systems defined. Load sample data.
          </p>
        )}
      </div>
    </div>
  );
}
