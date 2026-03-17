import { useMapInteractionStore, selectHeatmapResults } from '../../stores/mapInteractionStore.js';
import { useCellStore } from '../../stores/cellStore.js';
import { useSystemStore } from '../../stores/systemStore.js';
import { exportResultsCSV, downloadFile } from '../../services/exportService.js';
import { generateKML, downloadKML } from '../../services/kmlExporter.js';
import { Tooltip } from '../ui/Tooltip.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { formatCoordinate } from '../../utils/coordinateConverter.js';
import type { AnalysisStatistics, GridPointResult, AnalysisModuleType } from '../../models/types.js';

export function ResultsPanel() {
  const results = useMapInteractionStore(selectHeatmapResults);
  const selectedPoint = useMapInteractionStore((s) => s.selectedGridPoint);
  const stats = useMapInteractionStore((s) => s.analysisStats);
  const layers = useMapInteractionStore((s) => s.layers);
  const activeLayerId = useMapInteractionStore((s) => s.activeLayerId);
  const activeLayer = layers.find((l) => l.id === activeLayerId);
  const selectedSystem = useSystemStore((s) => s.selectedSystem());

  if (results.length === 0) {
    return (
      <div className="text-xs text-slate-400 text-center py-8">
        No results yet. Run an analysis from the Analysis tab.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-700">
        Results ({results.length} grid points)
        {activeLayer && (
          <span className="ml-1 font-normal text-slate-400">
            — {activeLayer.name}
          </span>
        )}
      </h3>

      {/* Target-specific result for Module 3 — shown prominently above grid stats */}
      {activeLayer?.moduleType === 'module3' && selectedPoint && selectedPoint.decision_result && (
        <TargetResultHighlight point={selectedPoint} targetLabel={activeLayer.targetLabel} />
      )}

      {/* Statistics summary */}
      {stats && <StatisticsSummary stats={stats} />}

      {/* Selected point detail (generic — for clicking grid points) */}
      {selectedPoint && activeLayer?.moduleType !== 'module3' && (
        <PointDetail
          point={selectedPoint}
          moduleType={activeLayer?.moduleType}
          systemName={selectedSystem?.name}
        />
      )}
      {selectedPoint && activeLayer?.moduleType === 'module3' && !selectedPoint.decision_result && (
        <PointDetail point={selectedPoint} />
      )}

      {/* Quick stats from results */}
      {!stats && <QuickStats results={results} moduleType={activeLayer?.moduleType} />}

      {/* Export buttons */}
      <ExportButtons results={results} />
    </div>
  );
}

function StatisticsSummary({ stats }: { stats: AnalysisStatistics }) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-slate-600">Comparison Statistics</div>

      <div className="grid grid-cols-2 gap-2">
        <StatCard
          label="Success Rate"
          value={`${stats.success_rate_percent.toFixed(1)}%`}
          color={stats.success_rate_percent >= 70 ? 'text-green-600' : stats.success_rate_percent >= 50 ? 'text-amber-600' : 'text-red-600'}
        />
        <StatCard
          label="Median Margin"
          value={`${stats.median_margin_db >= 0 ? '+' : ''}${stats.median_margin_db.toFixed(1)} dB`}
          color={stats.median_margin_db >= 5 ? 'text-green-600' : stats.median_margin_db >= 0 ? 'text-amber-600' : 'text-red-600'}
        />
        <StatCard
          label="P5 Margin"
          value={`${stats.p5_margin_db >= 0 ? '+' : ''}${stats.p5_margin_db.toFixed(1)} dB`}
          color="text-slate-600"
        />
        <StatCard
          label="P95 Margin"
          value={`${stats.p95_margin_db >= 0 ? '+' : ''}${stats.p95_margin_db.toFixed(1)} dB`}
          color="text-slate-600"
        />
      </div>

      {/* Area breakdown */}
      <div className="text-xs font-medium text-slate-600 mt-3">Area Breakdown</div>
      <div className="space-y-1">
        <BreakdownBar label="Excellent (>10dB)" pct={stats.area_breakdown.excellent_percent} color="bg-green-700" />
        <BreakdownBar label="Good (5-10dB)" pct={stats.area_breakdown.good_percent} color="bg-green-500" />
        <BreakdownBar label="Marginal (0-5dB)" pct={stats.area_breakdown.marginal_percent} color="bg-yellow-500" />
        <BreakdownBar label="Partial" pct={stats.area_breakdown.partial_percent} color="bg-orange-500" />
        <BreakdownBar label="Failure" pct={stats.area_breakdown.failure_percent} color="bg-red-500" />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-slate-50 rounded p-2">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className={`text-sm font-bold ${color}`}>{value}</div>
    </div>
  );
}

function BreakdownBar({
  label,
  pct,
  color,
}: {
  label: string;
  pct: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-slate-500 w-24 shrink-0">{label}</span>
      <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <span className="text-[10px] text-slate-500 w-10 text-right">
        {pct.toFixed(1)}%
      </span>
    </div>
  );
}

function QuickStats({ results, moduleType }: { results: GridPointResult[]; moduleType?: AnalysisModuleType }) {
  const rssValues = results
    .map((r) => moduleType === 'module2' ? r.system_rss_dbm : (r.system_rss_dbm ?? r.serving_cell_rss_dbm))
    .filter((v): v is number => v !== undefined);

  if (rssValues.length === 0) return null;

  // Use reduce instead of Math.min(...spread) to avoid stack overflow on large arrays
  const min = rssValues.reduce((a, b) => (b < a ? b : a), Infinity);
  const max = rssValues.reduce((a, b) => (b > a ? b : a), -Infinity);
  const avg = rssValues.reduce((a, b) => a + b, 0) / rssValues.length;

  const label = moduleType === 'module2' ? 'System RSS' : 'RSS';

  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-slate-600">Quick Stats</div>
      <div className="grid grid-cols-3 gap-2">
        <StatCard label={`Min ${label}`} value={`${min.toFixed(1)} dBm`} color="text-slate-600" />
        <StatCard label={`Avg ${label}`} value={`${avg.toFixed(1)} dBm`} color="text-slate-600" />
        <StatCard label={`Max ${label}`} value={`${max.toFixed(1)} dBm`} color="text-slate-600" />
      </div>
    </div>
  );
}

function ExportButtons({ results }: { results: GridPointResult[] }) {
  const cells = useCellStore((s) => s.cells);
  const targetPoint = useMapInteractionStore((s) => s.targetPoint);
  const deploymentPoint = useMapInteractionStore((s) => s.deploymentPoint);

  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-slate-600">Export</div>
      <div className="flex gap-1">
        <Tooltip content="Export results as CSV spreadsheet">
          <button
            className="flex-1 px-2 py-1.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
            onClick={() => {
              const csv = exportResultsCSV(results);
              downloadFile(csv, 'cellpredict-results.csv', 'text/csv');
            }}
          >
            CSV
          </button>
        </Tooltip>
        <Tooltip content="Export results as Google Earth KML file">
          <button
            className="flex-1 px-2 py-1.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
            onClick={() => {
              const kml = generateKML({
                cells,
                results,
                targetPoint,
                deploymentPoint,
              });
              downloadKML(kml);
            }}
          >
            KML
          </button>
        </Tooltip>
        <Tooltip content="Export raw results as JSON data">
          <button
            className="flex-1 px-2 py-1.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
            onClick={() => {
              const json = JSON.stringify(results, null, 2);
              downloadFile(json, 'cellpredict-results.json', 'application/json');
            }}
          >
            JSON
          </button>
        </Tooltip>
      </div>
    </div>
  );
}

function TargetResultHighlight({
  point,
  targetLabel,
}: {
  point: GridPointResult;
  targetLabel?: string;
}) {
  const decisionColor =
    point.decision_result === 'SUCCESS'
      ? 'border-green-300 bg-green-50'
      : point.decision_result === 'PARTIAL'
        ? 'border-amber-300 bg-amber-50'
        : 'border-red-300 bg-red-50';

  const decisionTextColor =
    point.decision_result === 'SUCCESS'
      ? 'text-green-700'
      : point.decision_result === 'PARTIAL'
        ? 'text-amber-700'
        : 'text-red-700';

  return (
    <div className={`border-2 rounded-lg p-3 space-y-1.5 ${decisionColor}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">
          At Target {targetLabel ? `(${targetLabel})` : ''}
        </span>
        <span className={`text-sm font-bold ${decisionTextColor}`}>
          {point.decision_result}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px]">
        <span className="text-slate-500">System RSS</span>
        <span className="font-medium">{point.system_rss_dbm?.toFixed(1) ?? 'N/A'} dBm</span>
        <span className="text-slate-500">Serving RSS</span>
        <span className="font-medium">{point.serving_cell_rss_dbm.toFixed(1)} dBm</span>
        <span className="text-slate-500">Margin</span>
        <span className={`font-bold ${(point.margin_db ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {(point.margin_db ?? 0) >= 0 ? '+' : ''}{point.margin_db?.toFixed(1) ?? '0'} dB
        </span>
        <span className="text-slate-500">Serving Cell</span>
        <span className="truncate">{point.serving_cell_id || 'N/A'}</span>
      </div>

      {/* Decision logic details */}
      {point.confidence_notes.length > 0 && (
        <div className="mt-1.5 pt-1.5 border-t border-current/10 space-y-0.5">
          <div className="text-[10px] font-medium text-slate-500">Decision Logic:</div>
          {point.confidence_notes
            .filter((n) => n.includes('>') || n.includes('<') || n.includes('RSS') || n.includes('RSRP') || n.includes('Qhyst'))
            .slice(0, 4)
            .map((note, i) => (
              <div key={i} className="text-[10px] text-slate-500 flex items-start gap-1">
                <span className={note.includes('>') && !note.includes('<=') ? 'text-green-600' : 'text-red-500'}>
                  {note.includes('>') && !note.includes('<=') ? '\u2713' : '\u2717'}
                </span>
                <span>{note}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function PointDetail({
  point,
  moduleType,
  systemName,
}: {
  point: GridPointResult;
  moduleType?: AnalysisModuleType;
  systemName?: string;
}) {
  const isModule2 = moduleType === 'module2';
  const coordinateFormat = useUISettingsStore((s) => s.coordinateFormat);

  return (
    <div className="border border-slate-200 rounded p-2 space-y-1 text-xs">
      <div className="font-medium text-slate-600">Selected Point</div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px]">
        <span className="text-slate-400">Location</span>
        <span>{formatCoordinate(point.lat, point.lng, coordinateFormat)}</span>
        <span className="text-slate-400">{isModule2 ? 'System' : 'Serving Cell'}</span>
        <span>{isModule2 ? (systemName ?? 'N/A') : (point.serving_cell_id || 'N/A')}</span>
        <span className="text-slate-400">Serving RSS</span>
        <span>{point.serving_cell_rss_dbm.toFixed(1)} dBm</span>
        {point.system_rss_dbm !== undefined && (
          <>
            <span className="text-slate-400">System RSS</span>
            <span>{point.system_rss_dbm.toFixed(1)} dBm</span>
          </>
        )}
        {point.decision_result && (
          <>
            <span className="text-slate-400">Decision</span>
            <span
              className={`font-bold ${
                point.decision_result === 'SUCCESS'
                  ? 'text-green-600'
                  : point.decision_result === 'PARTIAL'
                    ? 'text-amber-600'
                    : 'text-red-600'
              }`}
            >
              {point.decision_result}
            </span>
          </>
        )}
        {point.margin_db !== undefined && (
          <>
            <span className="text-slate-400">Margin</span>
            <span>
              {point.margin_db >= 0 ? '+' : ''}
              {point.margin_db.toFixed(1)} dB
            </span>
          </>
        )}
        <span className="text-slate-400">Confidence</span>
        <span
          className={
            point.confidence === 'high'
              ? 'text-green-600'
              : point.confidence === 'medium'
                ? 'text-amber-600'
                : 'text-red-600'
          }
        >
          {point.confidence}
        </span>
      </div>

      {point.neighboring_cells.length > 0 && (
        <div className="mt-2">
          <div className="text-[10px] text-slate-400 mb-0.5">
            Neighbors ({point.neighboring_cells.length})
          </div>
          {point.neighboring_cells.slice(0, 5).map((n) => (
            <div key={n.sector_id} className="text-[10px] text-slate-500">
              {n.cell_id} ({n.rss_dbm.toFixed(1)} dBm, {n.distance_km.toFixed(2)} km)
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
