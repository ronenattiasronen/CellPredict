import { useEffect } from 'react';
import { MapContainer } from './components/map/MapContainer.js';
import { SidePanel } from './components/panels/SidePanel.js';
import { MapToolbar } from './components/toolbar/MapToolbar.js';
import { useCellStore } from './stores/cellStore.js';
import { useSystemStore } from './stores/systemStore.js';
import { generateSampleCells, SAMPLE_SYSTEMS } from './constants/sampleData.js';

function App() {
  // Load sample data on first mount if stores are empty
  useEffect(() => {
    const { cells, setCells } = useCellStore.getState();
    if (cells.length === 0) {
      setCells(generateSampleCells('small'));
    }
    const { systems, setSystems } = useSystemStore.getState();
    if (systems.length === 0) {
      setSystems(SAMPLE_SYSTEMS);
    }
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-slate-800 text-white px-4 py-2 flex items-center gap-4 shrink-0 z-50">
        <h1 className="text-lg font-bold tracking-tight">CellPredict</h1>
        <span className="text-slate-400 text-sm hidden sm:inline">
          RF Coverage Prediction Tool
        </span>
        <div className="flex-1" />
        <MapToolbar />
      </header>

      {/* Main content: Map + Side Panel */}
      <main className="flex-1 flex min-h-0">
        <div className="flex-1 relative">
          <MapContainer />
        </div>
        <SidePanel />
      </main>
    </div>
  );
}

export default App;
