import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { Tooltip } from '../ui/Tooltip.js';
import { CellPanel } from './CellPanel.js';
import { SystemPanel } from './SystemPanel.js';
import { AnalysisPanel } from './AnalysisPanel.js';
import { ResultsPanel } from './ResultsPanel.js';
import { ScenarioManager } from './ScenarioManager.js';
import { BuildingsPanel } from './BuildingsPanel.js';
import { TerrainPanel } from './TerrainPanel.js';

const TABS = [
  { key: 'cells' as const, label: 'Cells', tooltip: 'Manage cell sites and import data' },
  { key: 'systems' as const, label: 'Systems', tooltip: 'Configure CSS system profiles' },
  { key: 'analysis' as const, label: 'Analysis', tooltip: 'Run prediction analysis modules' },
  { key: 'results' as const, label: 'Results', tooltip: 'View analysis results and export data' },
  { key: 'scenarios' as const, label: 'Scenarios', tooltip: 'Compare saved analysis scenarios' },
  { key: 'buildings' as const, label: 'Buildings', tooltip: 'Add buildings with heights for RF obstruction analysis' },
  { key: 'terrain' as const, label: 'Terrain', tooltip: 'Terrain elevation for diffraction analysis' },
];

export function SidePanel() {
  const { sidePanelOpen, sidePanelTab, setSidePanelTab, setSidePanelOpen } =
    useUISettingsStore();

  if (!sidePanelOpen) {
    return (
      <Tooltip content="Expand side panel" position="left">
        <button
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-white border border-slate-200 px-1 py-4 rounded-l shadow z-10"
          onClick={() => setSidePanelOpen(true)}
        >
          <span className="text-slate-400 text-xs writing-mode-vertical">Panel</span>
        </button>
      </Tooltip>
    );
  }

  return (
    <aside className="w-96 bg-white border-l border-slate-200 flex flex-col shrink-0 z-10">
      {/* Tab bar */}
      <div className="flex border-b border-slate-200 shrink-0">
        {TABS.map((tab) => (
          <Tooltip key={tab.key} content={tab.tooltip} position="bottom">
            <button
              className={`flex-1 px-1.5 py-2 text-[10px] font-medium transition-colors
                ${
                  sidePanelTab === tab.key
                    ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              onClick={() => setSidePanelTab(tab.key)}
            >
              {tab.label}
            </button>
          </Tooltip>
        ))}
        <Tooltip content="Collapse side panel" position="bottom">
          <button
            className="px-2 py-2 text-slate-400 hover:text-slate-600 text-xs"
            onClick={() => setSidePanelOpen(false)}
          >
            &times;
          </button>
        </Tooltip>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-3">
        {sidePanelTab === 'cells' && <CellPanel />}
        {sidePanelTab === 'systems' && <SystemPanel />}
        {sidePanelTab === 'analysis' && <AnalysisPanel />}
        {sidePanelTab === 'results' && <ResultsPanel />}
        {sidePanelTab === 'scenarios' && <ScenarioManager />}
        {sidePanelTab === 'buildings' && <BuildingsPanel />}
        {sidePanelTab === 'terrain' && <TerrainPanel />}
      </div>
    </aside>
  );
}
