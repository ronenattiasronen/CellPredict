import { useCallback } from 'react';
import { useCellStore } from '../../stores/cellStore.js';
import { useSystemStore } from '../../stores/systemStore.js';
import { useShallow } from 'zustand/react/shallow';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { generateGrid, generateExpandedGrid } from '../../modules/grid/gridGenerator.js';
import { estimateMaxRange } from '../../modules/propagation/rangeEstimator.js';
import { generateBestServerMap } from '../../modules/prediction/serving-cell/bestServerMap.js';
import { reversePositioningSweep } from '../../modules/prediction/reverse/reversePositioning.js';
import { runComparisonAtPoint, runComparisonFromModule1 } from '../../modules/prediction/comparison/comparisonEngine.js';
import type { Technology } from '../../models/types.js';
import { computeStatistics } from '../../modules/prediction/comparison/statisticsEngine.js';
import { Tooltip } from '../ui/Tooltip.js';
import { useBuildingStore } from '../../stores/buildingStore.js';

export function AnalysisPanel() {
  const cells = useCellStore(useShallow((s) => s.filteredCells()));
  const selectedSystem = useSystemStore((s) => s.selectedSystem());
  const { environmentType, reliabilityPercent, gridResolutionM, hm_m } =
    useUISettingsStore();

  const {
    polygon,
    targetPoint,
    targetPoints,
    activeTargetId,
    deploymentPoint,
    isComputing,
    setIsComputing,
    setComputeProgress,
  } = useMapInteractionStore();

  const buildings = useBuildingStore((s) => s.buildings);

  const activeTarget = targetPoints.find((t) => t.id === activeTargetId);
  const activeTargetLabel = activeTarget?.label ?? 'T?';

  const params = {
    environmentType,
    reliabilityPercent,
    hm_m,
    technology: (selectedSystem?.technology ?? '4G') as Technology,
  };

  const runModule1 = useCallback(() => {
    if (!polygon || cells.length === 0) return;
    setIsComputing(true);
    setComputeProgress(0);

    setTimeout(() => {
      try {
        const grid = generateGrid(polygon, gridResolutionM);
        setComputeProgress(20);
        const results = generateBestServerMap(grid, cells, params, buildings.length > 0 ? buildings : undefined);
        useMapInteractionStore.getState().addLayer({
          name: 'Best Server Map',
          moduleType: 'module1',
          results,
          stats: null,
          visible: true,
          createdAt: Date.now(),
        });
        setComputeProgress(100);
      } finally {
        setIsComputing(false);
      }
    }, 50);
  }, [polygon, cells, gridResolutionM, params, setIsComputing, setComputeProgress]);

  const runModule2 = useCallback(() => {
    if (!polygon || !targetPoint || !selectedSystem) return;
    setIsComputing(true);
    setComputeProgress(0);

    setTimeout(() => {
      try {
        // Use expanded grid for Module 2 — extend until no reception
        const bufferKm = estimateMaxRange({
          tx_power_dbm: selectedSystem.tx_power_dbm,
          antenna_gain_dbi: selectedSystem.antenna_gain_dbi,
          frequency_mhz: selectedSystem.frequency_mhz,
          sensitivity_dbm: selectedSystem.sensitivity_dbm,
          environmentType,
          additional_losses_db: selectedSystem.additional_losses_db,
          antenna_height_m: selectedSystem.antenna_height_m,
        });
        const grid = generateExpandedGrid(polygon, gridResolutionM, bufferKm);
        setComputeProgress(20);
        const results = reversePositioningSweep(
          grid,
          targetPoint,
          selectedSystem,
          params,
          buildings.length > 0 ? buildings : undefined,
        );
        useMapInteractionStore.getState().addLayer({
          name: `Reverse (${activeTargetLabel})`,
          moduleType: 'module2',
          results,
          stats: null,
          visible: true,
          createdAt: Date.now(),
          targetLabel: activeTargetLabel,
        });
        setComputeProgress(100);
      } finally {
        setIsComputing(false);
      }
    }, 50);
  }, [polygon, targetPoint, selectedSystem, gridResolutionM, params, activeTargetLabel, setIsComputing, setComputeProgress]);

  // Check if Module 1 has been run (needed for Module 3)
  const { layers } = useMapInteractionStore();
  const hasModule1Layer = layers.some((l) => l.moduleType === 'module1');

  const runModule3 = useCallback(() => {
    if (!targetPoint || !deploymentPoint || !selectedSystem || cells.length === 0)
      return;

    // Find the most recent Module 1 layer
    const storeState = useMapInteractionStore.getState();
    const module1Layers = storeState.layers.filter((l) => l.moduleType === 'module1');
    const module1Layer = module1Layers[module1Layers.length - 1];
    if (!module1Layer || module1Layer.results.length === 0) return;

    setIsComputing(true);
    setComputeProgress(0);

    setTimeout(() => {
      try {
        setComputeProgress(10);

        // Grid-based comparison using Module 1 results
        const gridResults = runComparisonFromModule1(
          module1Layer.results,
          deploymentPoint,
          cells,
          selectedSystem,
          params,
          buildings.length > 0 ? buildings : undefined,
        );
        setComputeProgress(80);

        // Also compute the target-specific result for prominent display
        const targetResult = runComparisonAtPoint(
          targetPoint,
          deploymentPoint,
          cells,
          selectedSystem,
          params,
        );
        setComputeProgress(90);

        const stats = computeStatistics(gridResults);

        storeState.addLayer({
          name: `Comparison (${activeTargetLabel})`,
          moduleType: 'module3',
          results: gridResults,
          stats,
          visible: true,
          createdAt: Date.now(),
          targetLabel: activeTargetLabel,
        });

        // Set target-specific result for prominent display in results panel
        storeState.setSelectedGridPoint(targetResult);
        setComputeProgress(100);
      } finally {
        setIsComputing(false);
      }
    }, 50);
  }, [targetPoint, deploymentPoint, selectedSystem, cells, params, activeTargetLabel, buildings, setIsComputing, setComputeProgress]);

  // Target status detail
  const targetDetail =
    targetPoints.length === 0
      ? 'Not placed'
      : targetPoints.length === 1
        ? `${targetPoints[0].label}: ${targetPoints[0].lat.toFixed(4)}, ${targetPoints[0].lng.toFixed(4)}`
        : `${targetPoints.length} targets, ${activeTargetLabel} active`;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-700">Analysis</h3>

      {/* Status indicators */}
      <div className="space-y-1 text-xs">
        <StatusRow label="Cells" ok={cells.length > 0} detail={`${cells.length} loaded`} />
        <StatusRow label="System" ok={!!selectedSystem} detail={selectedSystem?.name ?? 'Not selected'} />
        <StatusRow label="Polygon" ok={!!polygon} detail={polygon ? 'Drawn' : 'Not drawn'} />
        <StatusRow label="Target" ok={targetPoints.length > 0} detail={targetDetail} />
        <StatusRow label="Deploy" ok={!!deploymentPoint} detail={deploymentPoint ? `${deploymentPoint.lat.toFixed(4)}, ${deploymentPoint.lng.toFixed(4)}` : 'Not placed'} />
        <StatusRow label="Buildings" ok={buildings.length > 0} detail={buildings.length > 0 ? `${buildings.length} loaded (used in analysis)` : 'None'} />
      </div>

      {/* Target selector — shown when multiple targets exist */}
      {targetPoints.length > 1 && (
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Active Target</label>
          <select
            className="w-full text-xs rounded border border-slate-200 px-2 py-1"
            value={activeTargetId ?? ''}
            onChange={(e) =>
              useMapInteractionStore
                .getState()
                .setActiveTargetId(e.target.value)
            }
          >
            {targetPoints.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} ({t.lat.toFixed(4)}, {t.lng.toFixed(4)})
              </option>
            ))}
          </select>
        </div>
      )}

      {isComputing && (
        <div className="bg-blue-50 rounded p-2 text-xs text-blue-600 text-center">
          Computing...
        </div>
      )}

      {/* Module buttons */}
      <div className="space-y-2">
        <Tooltip content="Generate best server coverage map within polygon" position="left">
          <button
            className="w-full px-3 py-2 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            onClick={runModule1}
            disabled={!polygon || cells.length === 0 || isComputing}
          >
            Module 1: Best Server Map
          </button>
        </Tooltip>

        <Tooltip content="Find optimal deployment positions via reverse analysis" position="left">
          <button
            className="w-full px-3 py-2 rounded text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            onClick={runModule2}
            disabled={!polygon || !targetPoint || !selectedSystem || isComputing}
          >
            Module 2: Reverse ({activeTargetLabel})
          </button>
        </Tooltip>

        <Tooltip
          content={
            !hasModule1Layer
              ? 'Run Module 1 (Best Server Map) first'
              : 'Compare CSS system vs serving cells across coverage area'
          }
          position="left"
        >
          <button
            className="w-full px-3 py-2 rounded text-xs font-medium bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            onClick={runModule3}
            disabled={
              !targetPoint ||
              !deploymentPoint ||
              !selectedSystem ||
              cells.length === 0 ||
              !hasModule1Layer ||
              isComputing
            }
          >
            Module 3: Comparison ({activeTargetLabel})
          </button>
        </Tooltip>
      </div>

      {/* Grid resolution control */}
      <div className="space-y-1">
        <Tooltip content="Grid spacing in meters — finer means more accurate but slower" position="left">
          <label className="text-xs text-slate-500">
            Grid Resolution: {gridResolutionM}m
          </label>
        </Tooltip>
        <input
          type="range"
          min={25}
          max={500}
          step={25}
          value={gridResolutionM}
          onChange={(e) =>
            useUISettingsStore
              .getState()
              .setGridResolutionM(Number(e.target.value))
          }
          className="w-full h-1 accent-blue-600"
        />
        <div className="flex justify-between text-[10px] text-slate-400">
          <span>25m (fine)</span>
          <span>500m (coarse)</span>
        </div>
      </div>
    </div>
  );
}

function StatusRow({
  label,
  ok,
  detail,
}: {
  label: string;
  ok: boolean;
  detail: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-green-500' : 'bg-slate-300'}`}
      />
      <span className="text-slate-500 w-14">{label}</span>
      <span className={`flex-1 truncate ${ok ? 'text-slate-700' : 'text-slate-400'}`}>
        {detail}
      </span>
    </div>
  );
}
