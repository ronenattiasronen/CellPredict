import { useCallback, useEffect, useState } from 'react';
import { useCellStore } from '../../stores/cellStore.js';
import { useSystemStore } from '../../stores/systemStore.js';
import { useShallow } from 'zustand/react/shallow';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { generateGrid, generateExpandedGrid, GridTooLargeError } from '../../modules/grid/gridGenerator.js';
import { estimateMaxRange } from '../../modules/propagation/rangeEstimator.js';
import { generateBestServerMapAsync } from '../../modules/prediction/serving-cell/bestServerMap.js';
import { reversePositioningSweepAsync } from '../../modules/prediction/reverse/reversePositioning.js';
import { runComparisonAtPoint, runComparisonFromModule1Async } from '../../modules/prediction/comparison/comparisonEngine.js';
import type { Technology, GeoPolygon, Building, ComparisonConfig, Cell, EnvironmentType } from '../../models/types.js';
import * as turf from '@turf/turf';
import { computeStatistics } from '../../modules/prediction/comparison/statisticsEngine.js';

/** Hard caps on max propagation range by environment (km) — mirrors rangeEstimator.ts */
const RANGE_CAPS: Record<string, number> = {
  dense_urban: 3,
  urban: 5,
  suburban: 8,
  rural: 12,
};

/**
 * Filter cells to only those within propagation range of the polygon.
 * Cells beyond 2× the environment range cap cannot possibly be serving cells
 * at any point inside the polygon, so they're safely excluded.
 *
 * This prevents terrain bounds from expanding to cover distant regions
 * (e.g. cells imported from another city when the polygon is in Tel Aviv).
 */
function filterCellsNearPolygon(
  cells: Cell[],
  polygonCoordinates: number[][][],
  environmentType: EnvironmentType,
): Cell[] {
  const turfPoly = turf.polygon(polygonCoordinates);
  const center = turf.centroid(turfPoly);
  const centerCoords = center.geometry.coordinates; // [lng, lat]

  const envCap = RANGE_CAPS[environmentType] ?? 12;
  const maxRange = envCap * 2; // 2× buffer for safety

  const nearby = cells.filter((c) =>
    turf.distance([c.longitude, c.latitude], centerCoords, { units: 'kilometers' }) <= maxRange,
  );

  // Safety fallback: if filter excludes everything, use all cells
  return nearby.length > 0 ? nearby : cells;
}
import { Tooltip } from '../ui/Tooltip.js';
import { useBuildingStore } from '../../stores/buildingStore.js';
import { getBuildingsInBounds, getCachedTileCount } from '../../services/buildingDbService.js';
import { useTerrainStore } from '../../stores/terrainStore.js';
import { buildStreamingElevationLookup, getCachedTerrainTileCount } from '../../services/elevationDbService.js';
import type { ElevationLookupFn } from '../../services/elevationDbService.js';
import { CoordinateEditor } from './CoordinateEditor.js';
import { formatCoordinate } from '../../utils/coordinateConverter.js';

export function AnalysisPanel() {
  const cells = useCellStore(useShallow((s) => s.filteredCells()));
  const selectedSystem = useSystemStore((s) => s.selectedSystem());
  const { environmentType, reliabilityPercent, gridResolutionM, hm_m, comparisonConfig, coordinateFormat } =
    useUISettingsStore();

  const {
    polygon,
    polygons,
    activePolygonId,
    targetPoint,
    targetPoints,
    activeTargetId,
    deploymentPoint,
    deploymentPoints,
    activeDeploymentId,
    isComputing,
    computeProgress,
    setIsComputing,
    setComputeProgress,
  } = useMapInteractionStore();

  const activePolygon = polygons.find((p) => p.id === activePolygonId);

  const sessionBuildings = useBuildingStore((s) => s.buildings);
  const terrainEnabled = useTerrainStore((s) => s.terrainEnabled);

  const activeTarget = targetPoints.find((t) => t.id === activeTargetId);
  const activeTargetLabel = activeTarget?.label ?? 'T?';

  const [showTargetCoordEditor, setShowTargetCoordEditor] = useState(false);
  const [showDeployCoordEditor, setShowDeployCoordEditor] = useState(false);
  const [dbBuildingCount, setDbBuildingCount] = useState<number | null>(null);
  const [module2HeatmapMode, setModule2HeatmapMode] = useState<'expanded' | 'polygon'>('expanded');

  // Proactive check: on mount, query IndexedDB to see if building tiles exist
  useEffect(() => {
    getCachedTileCount()
      .then((tileCount) => {
        if (tileCount > 0) {
          // Tiles exist — set a placeholder so the status shows "checking..."
          // The exact count will be set when a module actually runs
          setDbBuildingCount(-1); // -1 = "tiles exist, count pending"
        } else {
          setDbBuildingCount(0);
        }
      })
      .catch(() => {
        // IndexedDB not available or store doesn't exist yet
        setDbBuildingCount(0);
      });
  }, []);

  const params = {
    environmentType,
    reliabilityPercent,
    hm_m,
    technology: (selectedSystem?.technology ?? '4G') as Technology,
    comparisonConfig,
  };

  /** Merge session buildings with persistent DB buildings (dedup by ID) */
  const getAllBuildingsForBounds = useCallback(async (bounds: {
    south: number; west: number; north: number; east: number;
  }): Promise<Building[]> => {
    try {
      const dbBuildings = await getBuildingsInBounds(bounds);
      setDbBuildingCount(dbBuildings.length); // Always update count (even if 0)
      if (dbBuildings.length === 0 && sessionBuildings.length === 0) return [];

      // Merge: session buildings take priority (may have user edits)
      const sessionIds = new Set(sessionBuildings.map((b) => b.id));
      const merged = [...sessionBuildings];
      for (const b of dbBuildings) {
        if (!sessionIds.has(b.id)) merged.push(b);
      }
      return merged;
    } catch (err) {
      console.warn('[AnalysisPanel] Failed to load buildings from DB:', err);
      return sessionBuildings.length > 0 ? sessionBuildings : [];
    }
  }, [sessionBuildings]);

  /**
   * Compute terrain bounds covering all TX→RX paths for a module.
   * Terrain obstructions can be anywhere along the full path, so bounds
   * must encompass all endpoints (polygon + cells + target + deployment).
   */
  const computeTerrainBounds = useCallback((
    polygonBbox: [number, number, number, number],
    cellLocations?: Array<{ lat: number; lng: number }>,
    target?: { lat: number; lng: number } | null,
    deployment?: { lat: number; lng: number } | null,
    bufferKm?: number,
  ): { south: number; west: number; north: number; east: number } => {
    let south = polygonBbox[1], west = polygonBbox[0];
    let north = polygonBbox[3], east = polygonBbox[2];

    // Expand to include all cell locations
    if (cellLocations) {
      for (const loc of cellLocations) {
        south = Math.min(south, loc.lat);
        north = Math.max(north, loc.lat);
        west = Math.min(west, loc.lng);
        east = Math.max(east, loc.lng);
      }
    }

    // Expand to include target point
    if (target) {
      south = Math.min(south, target.lat);
      north = Math.max(north, target.lat);
      west = Math.min(west, target.lng);
      east = Math.max(east, target.lng);
    }

    // Expand to include deployment point
    if (deployment) {
      south = Math.min(south, deployment.lat);
      north = Math.max(north, deployment.lat);
      west = Math.min(west, deployment.lng);
      east = Math.max(east, deployment.lng);
    }

    // Apply buffer margin (default 1km)
    const margin = (bufferKm ?? 1) / 111;
    const cosLat = Math.cos(((south + north) / 2) * Math.PI / 180);
    south -= margin;
    north += margin;
    west -= margin / cosLat;
    east += margin / cosLat;

    return { south, west, north, east };
  }, []);

  /**
   * Get elevation lookup for a bounding box.
   * Returns undefined if terrain is disabled or tiles cannot be fetched.
   */
  const getElevationLookup = useCallback(async (
    bounds: { south: number; west: number; north: number; east: number },
    onTerrainProgress?: (loaded: number, total: number) => void,
  ): Promise<ElevationLookupFn | undefined> => {
    if (!terrainEnabled) return undefined;
    try {
      const lookup = await buildStreamingElevationLookup(bounds, 15, onTerrainProgress);
      // Update cached tile count in terrain store
      const tileCount = await getCachedTerrainTileCount();
      useTerrainStore.getState().setCachedTileCount(tileCount);
      return lookup ?? undefined;
    } catch (err) {
      console.warn('[AnalysisPanel] Failed to fetch terrain data:', err);
      return undefined;
    }
  }, [terrainEnabled]);

  const runModule1 = useCallback(() => {
    if (!polygon || cells.length === 0) return;
    setIsComputing(true);
    setComputeProgress(0);

    setTimeout(async () => {
      try {
        const grid = generateGrid(polygon, gridResolutionM);
        setComputeProgress(10);

        // Get buildings from DB + session
        const turfPoly = turf.polygon(polygon.coordinates);
        const bbox = turf.bbox(turfPoly);
        const buildings = await getAllBuildingsForBounds({
          south: bbox[1], west: bbox[0], north: bbox[3], east: bbox[2],
        });
        setComputeProgress(15);

        // Filter cells to only those within propagation range of the polygon
        const nearbyCells = filterCellsNearPolygon(cells, polygon.coordinates, params.environmentType);

        // Fetch terrain tiles — bounds cover polygon + nearby cell locations only
        const cellLocations = nearbyCells.map((c) => ({ lat: c.latitude, lng: c.longitude }));
        const terrainBounds = computeTerrainBounds(bbox as [number, number, number, number], cellLocations);
        const elevationLookup = await getElevationLookup(terrainBounds, (loaded, total) => {
          // Terrain loading: 15% → 25% of overall progress
          const terrainPercent = total > 0 ? loaded / total : 1;
          setComputeProgress(15 + Math.round(terrainPercent * 10));
        });
        setComputeProgress(25);

        const results = await generateBestServerMapAsync(
          grid,
          nearbyCells,
          params,
          buildings.length > 0 ? buildings : undefined,
          elevationLookup,
          (sweepPercent) => {
            setComputeProgress(25 + Math.round(sweepPercent * 0.70));
          },
          100,
        );
        useMapInteractionStore.getState().addLayer({
          name: activePolygon ? `Best Server (${activePolygon.name})` : 'Best Server Map',
          moduleType: 'module1',
          results,
          stats: null,
          visible: true,
          createdAt: Date.now(),
          polygonId: activePolygonId ?? undefined,
        });
        setComputeProgress(100);
      } catch (err) {
        if (err instanceof GridTooLargeError) {
          alert(err.message);
        } else {
          console.error('[AnalysisPanel] Module 1 failed:', err);
        }
      } finally {
        setIsComputing(false);
      }
    }, 50);
  }, [polygon, cells, gridResolutionM, params, getAllBuildingsForBounds, computeTerrainBounds, getElevationLookup, setIsComputing, setComputeProgress, activePolygonId, activePolygon]);

  const runModule2 = useCallback(() => {
    if (!polygon || !targetPoint || !selectedSystem) return;
    setIsComputing(true);
    setComputeProgress(0);

    const usePolygonGrid = module2HeatmapMode === 'polygon';

    setTimeout(async () => {
      try {
        let grid: Array<{ lat: number; lng: number }>;
        let buildingBounds: { south: number; west: number; north: number; east: number };
        let terrainBufferKm: number;

        const turfPoly = turf.polygon(polygon.coordinates);
        const bbox = turf.bbox(turfPoly);

        if (usePolygonGrid) {
          grid = generateGrid(polygon, gridResolutionM);
          buildingBounds = {
            south: bbox[1], west: bbox[0], north: bbox[3], east: bbox[2],
          };
          terrainBufferKm = 1;
        } else {
          const bufferKm = estimateMaxRange({
            tx_power_dbm: selectedSystem.tx_power_dbm,
            antenna_gain_dbi: selectedSystem.antenna_gain_dbi,
            frequency_mhz: selectedSystem.frequency_mhz,
            sensitivity_dbm: selectedSystem.sensitivity_dbm,
            environmentType,
            additional_losses_db: selectedSystem.additional_losses_db,
            antenna_height_m: selectedSystem.antenna_height_m,
          });
          grid = generateExpandedGrid(polygon, gridResolutionM, bufferKm);
          buildingBounds = {
            south: bbox[1] - bufferKm / 111,
            west: bbox[0] - bufferKm / (111 * Math.cos(bbox[1] * Math.PI / 180)),
            north: bbox[3] + bufferKm / 111,
            east: bbox[2] + bufferKm / (111 * Math.cos(bbox[3] * Math.PI / 180)),
          };
          terrainBufferKm = bufferKm + 1;
        }
        setComputeProgress(5);

        const buildings = await getAllBuildingsForBounds(buildingBounds);
        setComputeProgress(8);

        // Fetch terrain tiles
        const terrainBounds = computeTerrainBounds(
          bbox as [number, number, number, number],
          undefined,
          targetPoint,
          undefined,
          terrainBufferKm,
        );
        const elevationLookup = await getElevationLookup(terrainBounds, (loaded, total) => {
          const terrainPercent = total > 0 ? loaded / total : 1;
          setComputeProgress(8 + Math.round(terrainPercent * 7));
        });
        setComputeProgress(15);

        // Async chunked sweep — yields between chunks so the UI stays responsive
        const results = await reversePositioningSweepAsync(
          grid,
          targetPoint,
          selectedSystem,
          params,
          buildings.length > 0 ? buildings : undefined,
          (sweepPercent) => {
            // Map sweep progress (0-100) into overall progress (15-100)
            setComputeProgress(15 + Math.round(sweepPercent * 0.85));
          },
          100,
          elevationLookup,
        );
        useMapInteractionStore.getState().addLayer({
          name: `Reverse (${activeTargetLabel})`,
          moduleType: 'module2',
          results,
          stats: null,
          visible: true,
          createdAt: Date.now(),
          targetLabel: activeTargetLabel,
          polygonId: activePolygonId ?? undefined,
          clipToPolygon: usePolygonGrid,
        });
        setComputeProgress(100);
      } finally {
        setIsComputing(false);
      }
    }, 50);
  }, [polygon, targetPoint, selectedSystem, gridResolutionM, environmentType, params, activeTargetLabel, getAllBuildingsForBounds, computeTerrainBounds, getElevationLookup, setIsComputing, setComputeProgress, activePolygonId, module2HeatmapMode]);

  // Check if Module 1 has been run (needed for Module 3)
  const { layers } = useMapInteractionStore();
  const hasModule1Layer = layers.some((l) => l.moduleType === 'module1');

  const runModule3 = useCallback(() => {
    if (!targetPoint || !deploymentPoint || !selectedSystem || cells.length === 0)
      return;

    const storeState = useMapInteractionStore.getState();
    const module1Layers = storeState.layers.filter((l) => l.moduleType === 'module1');
    const module1Layer = module1Layers[module1Layers.length - 1];
    if (!module1Layer || module1Layer.results.length === 0) return;

    setIsComputing(true);
    setComputeProgress(0);

    setTimeout(async () => {
      try {
        setComputeProgress(10);

        // Get buildings from DB + session
        let buildings: Building[] = [];
        let bbox: number[] = [0, 0, 0, 0];
        if (polygon) {
          const turfPoly = turf.polygon(polygon.coordinates);
          bbox = turf.bbox(turfPoly);
          buildings = await getAllBuildingsForBounds({
            south: bbox[1], west: bbox[0], north: bbox[3], east: bbox[2],
          });
        }
        setComputeProgress(15);

        // Filter cells to only those within propagation range
        const nearbyCells = polygon
          ? filterCellsNearPolygon(cells, polygon.coordinates, environmentType)
          : cells;

        // Fetch terrain tiles — bounds cover polygon + nearby cells + target + deployment
        const cellLocations = nearbyCells.map((c) => ({ lat: c.latitude, lng: c.longitude }));
        const terrainBounds = computeTerrainBounds(
          bbox as [number, number, number, number],
          cellLocations,
          targetPoint,
          deploymentPoint,
        );
        const elevationLookup = await getElevationLookup(terrainBounds, (loaded, total) => {
          const terrainPercent = total > 0 ? loaded / total : 1;
          setComputeProgress(15 + Math.round(terrainPercent * 10));
        });
        setComputeProgress(25);

        const gridResults = await runComparisonFromModule1Async(
          module1Layer.results,
          deploymentPoint,
          nearbyCells,
          selectedSystem,
          params,
          buildings.length > 0 ? buildings : undefined,
          elevationLookup,
          (sweepPercent) => {
            setComputeProgress(25 + Math.round(sweepPercent * 0.55));
          },
          100,
        );
        setComputeProgress(80);

        const targetResult = runComparisonAtPoint(
          targetPoint,
          deploymentPoint,
          nearbyCells,
          selectedSystem,
          params,
          buildings.length > 0 ? buildings : undefined,
          elevationLookup,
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
          polygonId: activePolygonId ?? undefined,
        });

        storeState.setSelectedGridPoint(targetResult);
        setComputeProgress(100);
      } finally {
        setIsComputing(false);
      }
    }, 50);
  }, [targetPoint, deploymentPoint, selectedSystem, cells, params, activeTargetLabel, polygon, getAllBuildingsForBounds, computeTerrainBounds, getElevationLookup, setIsComputing, setComputeProgress, activePolygonId]);

  // Target status detail
  const targetDetail =
    targetPoints.length === 0
      ? 'Not placed'
      : targetPoints.length === 1
        ? `${targetPoints[0].label}: ${formatCoordinate(targetPoints[0].lat, targetPoints[0].lng, coordinateFormat)}`
        : `${targetPoints.length} targets, ${activeTargetLabel} active`;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-700">Analysis</h3>

      {/* Status indicators */}
      <div className="space-y-1 text-xs">
        <StatusRow label="Cells" ok={cells.length > 0} detail={`${cells.length} loaded`} />
        <StatusRow label="System" ok={!!selectedSystem} detail={selectedSystem?.name ?? 'Not selected'} />
        <StatusRow
          label="Polygon"
          ok={!!polygon}
          detail={
            polygons.length === 0
              ? 'Not drawn'
              : activePolygon
                ? `${activePolygon.name}${polygons.length > 1 ? ` (${polygons.length} total)` : ''}`
                : 'Not drawn'
          }
        />

        {/* Target with coordinate editor */}
        <div>
          <div className="flex items-center gap-1">
            <StatusRow label="Target" ok={targetPoints.length > 0} detail={targetDetail} />
            {targetPoint && (
              <button
                className="text-[10px] text-blue-500 hover:text-blue-700 shrink-0"
                onClick={() => setShowTargetCoordEditor(!showTargetCoordEditor)}
                title="Edit coordinates"
              >
                {showTargetCoordEditor ? '\u2715' : '\u270E'}
              </button>
            )}
          </div>
          {showTargetCoordEditor && targetPoint && activeTarget && (
            <div className="ml-5 mt-1">
              <CoordinateEditor
                lat={targetPoint.lat}
                lng={targetPoint.lng}
                onUpdate={(lat, lng) => {
                  useMapInteractionStore.getState().updateTargetPoint(activeTarget.id, { lat, lng });
                }}
                label="Target"
              />
            </div>
          )}
        </div>

        {/* Deployment with coordinate editor */}
        <div>
          <div className="flex items-center gap-1">
            <StatusRow label="Deploy" ok={!!deploymentPoint} detail={deploymentPoint ? formatCoordinate(deploymentPoint.lat, deploymentPoint.lng, coordinateFormat) : 'Not placed'} />
            {deploymentPoint && (
              <button
                className="text-[10px] text-blue-500 hover:text-blue-700 shrink-0"
                onClick={() => setShowDeployCoordEditor(!showDeployCoordEditor)}
                title="Edit coordinates"
              >
                {showDeployCoordEditor ? '\u2715' : '\u270E'}
              </button>
            )}
          </div>
          {showDeployCoordEditor && deploymentPoint && (
            <div className="ml-5 mt-1">
              <CoordinateEditor
                lat={deploymentPoint.lat}
                lng={deploymentPoint.lng}
                onUpdate={(lat, lng) => {
                  useMapInteractionStore.getState().setDeploymentPoint({ lat, lng });
                }}
                label="Deploy"
              />
            </div>
          )}
        </div>

        <StatusRow
          label="Buildings"
          ok={sessionBuildings.length > 0 || (dbBuildingCount !== null && dbBuildingCount > 0)}
          detail={
            dbBuildingCount !== null && dbBuildingCount > 0
              ? `${sessionBuildings.length} session + ${dbBuildingCount} from DB`
              : dbBuildingCount === -1
                ? `${sessionBuildings.length} session + DB tiles found (run analysis to count)`
                : dbBuildingCount === 0 && sessionBuildings.length === 0
                  ? 'None (import via Buildings tab)'
                  : sessionBuildings.length > 0
                    ? `${sessionBuildings.length} loaded (used in analysis)`
                    : 'Checking DB...'
          }
        />
        <StatusRow
          label="Terrain"
          ok={terrainEnabled}
          detail={terrainEnabled ? 'Enabled (auto-fetch on analysis)' : 'Disabled (enable in Terrain tab)'}
        />
      </div>

      {/* Polygon selector — shown when polygons exist */}
      {polygons.length > 0 && (
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Active Polygon</label>
          <select
            className="w-full text-xs rounded border border-slate-200 px-2 py-1"
            value={activePolygonId ?? ''}
            onChange={(e) =>
              useMapInteractionStore
                .getState()
                .setActivePolygonId(e.target.value)
            }
          >
            {polygons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}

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
                {t.label} ({formatCoordinate(t.lat, t.lng, coordinateFormat)})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Deployment selector — shown when multiple deployment points exist */}
      {deploymentPoints.length > 1 && (
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Active Deployment</label>
          <select
            className="w-full text-xs rounded border border-slate-200 px-2 py-1"
            value={activeDeploymentId ?? ''}
            onChange={(e) =>
              useMapInteractionStore
                .getState()
                .setActiveDeploymentId(e.target.value)
            }
          >
            {deploymentPoints.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label} ({formatCoordinate(d.lat, d.lng, coordinateFormat)})
              </option>
            ))}
          </select>
        </div>
      )}

      {isComputing && (
        <div className="bg-blue-50 rounded p-2 text-xs text-blue-600">
          <div className="flex items-center justify-between mb-1">
            <span>Computing...</span>
            <span className="font-medium">{computeProgress}%</span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-1.5">
            <div
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-200"
              style={{ width: `${computeProgress}%` }}
            />
          </div>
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

        {/* Module 2 heatmap area toggle */}
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          <span>Heatmap Area:</span>
          <button
            className={`px-2 py-0.5 rounded ${module2HeatmapMode === 'expanded' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            onClick={() => setModule2HeatmapMode('expanded')}
            type="button"
          >
            Expanded
          </button>
          <button
            className={`px-2 py-0.5 rounded ${module2HeatmapMode === 'polygon' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            onClick={() => setModule2HeatmapMode('polygon')}
            type="button"
          >
            Within Polygon
          </button>
        </div>

        <Tooltip content="Find optimal deployment positions via reverse analysis" position="left">
          <button
            className="w-full px-3 py-2 rounded text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            onClick={runModule2}
            disabled={!polygon || !targetPoint || !selectedSystem || isComputing}
          >
            Module 2: Reverse ({activeTargetLabel})
          </button>
        </Tooltip>

        {/* Comparison Settings — shown above Module 3 button */}
        <ComparisonSettings technology={(selectedSystem?.technology ?? '4G') as Technology} />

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
      <GridResolutionSlider polygon={polygon} />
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

// --- Comparison Settings ---

function ComparisonSettings({ technology }: { technology: Technology }) {
  const [expanded, setExpanded] = useState(false);
  const config = useUISettingsStore((s) => s.comparisonConfig);

  const setConfig = (updates: Partial<ComparisonConfig>) => {
    useUISettingsStore.getState().setComparisonConfig(updates);
  };

  // Build formula text
  const formulaText = technology === '2G'
    ? `System RSS > ${ordinalStr(config.cellRank2G)} strongest cell RSS`
    : `System ${technology === '4G' ? 'RSRP' : 'RSS'} > Serving + Qhyst${config.requirePowerCondition && config.requireQhystCondition ? ' AND System Qhyst > Serving Qhyst' : config.requireQhystCondition ? ' (Qhyst only)' : ''}`;

  return (
    <div className="border border-slate-200 rounded overflow-hidden">
      <button
        className="w-full px-2 py-1.5 text-[10px] text-slate-500 hover:bg-slate-50 flex items-center justify-between"
        onClick={() => setExpanded(!expanded)}
      >
        <span>Comparison Logic: <span className="text-slate-700 font-medium">{formulaText}</span></span>
        <span>{expanded ? '\u25BE' : '\u25B8'}</span>
      </button>

      {expanded && (
        <div className="px-2 pb-2 space-y-2 border-t border-slate-100">
          {technology === '2G' ? (
            <div className="flex items-center gap-2 mt-2">
              <label className="text-[10px] text-slate-500">Compare against</label>
              <select
                className="text-[10px] rounded border border-slate-200 px-1 py-0.5"
                value={config.cellRank2G}
                onChange={(e) => setConfig({ cellRank2G: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{ordinalStr(n)} strongest cell</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="mt-2 space-y-1">
              <label className="text-[10px] text-slate-500 block">Required conditions for SUCCESS:</label>
              <label className="flex items-center gap-1.5 text-[10px] text-slate-600">
                <input
                  type="checkbox"
                  checked={config.requirePowerCondition}
                  onChange={(e) => setConfig({ requirePowerCondition: e.target.checked })}
                  className="w-3 h-3 accent-purple-600"
                />
                Power: System {technology === '4G' ? 'RSRP' : 'RSS'} {'>'} Serving + Qhyst
              </label>
              <label className="flex items-center gap-1.5 text-[10px] text-slate-600">
                <input
                  type="checkbox"
                  checked={config.requireQhystCondition}
                  onChange={(e) => setConfig({ requireQhystCondition: e.target.checked })}
                  className="w-3 h-3 accent-purple-600"
                />
                Qhyst: System Qhyst {'>'} Serving Qhyst
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ordinalStr(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

// --- Grid Resolution Slider ---

const RESOLUTION_STEPS = [5, 10, 15, 20, 25, 50, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500];

function estimateGridPoints(polygon: GeoPolygon | null, resolutionM: number): number | null {
  if (!polygon) return null;
  try {
    const turfPoly = turf.polygon(polygon.coordinates);
    const areaM2 = turf.area(turfPoly);
    return Math.round(areaM2 / (resolutionM * resolutionM));
  } catch {
    return null;
  }
}

function GridResolutionSlider({ polygon }: { polygon: GeoPolygon | null }) {
  const gridResolutionM = useUISettingsStore((s) => s.gridResolutionM);
  const sliderIndex = RESOLUTION_STEPS.indexOf(gridResolutionM);
  const currentIndex = sliderIndex >= 0 ? sliderIndex : RESOLUTION_STEPS.findIndex((v) => v >= gridResolutionM);

  const estimatedPoints = estimateGridPoints(polygon, gridResolutionM);

  const formatPoints = (n: number): string => {
    if (n >= 1_000_000) return `~${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `~${(n / 1_000).toFixed(1)}K`;
    return `~${n}`;
  };

  return (
    <div className="space-y-1">
      <Tooltip content="Grid spacing in meters -- finer means more accurate but slower" position="left">
        <label className="text-xs text-slate-500">
          Grid Resolution: {gridResolutionM}m
          {estimatedPoints !== null && (
            <span className="text-slate-400 ml-1">({formatPoints(estimatedPoints)} pts)</span>
          )}
        </label>
      </Tooltip>
      <input
        type="range"
        min={0}
        max={RESOLUTION_STEPS.length - 1}
        step={1}
        value={currentIndex >= 0 ? currentIndex : 0}
        onChange={(e) => {
          const idx = Number(e.target.value);
          const resolution = RESOLUTION_STEPS[idx];
          useUISettingsStore.getState().setGridResolutionM(resolution);
        }}
        className="w-full h-1 accent-blue-600"
      />
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>5m (finest)</span>
        <span>500m (coarse)</span>
      </div>
      {gridResolutionM <= 10 && estimatedPoints !== null && estimatedPoints > 5000 && (
        <div className="bg-amber-50 border border-amber-200 rounded px-2 py-1 text-[10px] text-amber-700">
          {formatPoints(estimatedPoints)} grid points -- computation may take longer
        </div>
      )}
    </div>
  );
}
