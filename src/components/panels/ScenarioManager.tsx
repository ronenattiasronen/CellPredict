import { useScenarioStore } from '../../stores/scenarioStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { useSystemStore } from '../../stores/systemStore.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { Tooltip } from '../ui/Tooltip.js';
import { formatCoordinate } from '../../utils/coordinateConverter.js';
import type { Scenario } from '../../models/types.js';

export function ScenarioManager() {
  const { scenarios, addScenario, removeScenario, sortedBySuccessRate } =
    useScenarioStore();
  const { deploymentPoint, analysisStats } = useMapInteractionStore();
  const selectedSystem = useSystemStore((s) => s.selectedSystem)();
  const { environmentType, reliabilityPercent } = useUISettingsStore();

  const canSave =
    deploymentPoint && selectedSystem && analysisStats;

  function handleSave() {
    if (!canSave) return;

    const scenario: Scenario = {
      scenario_id: `scen-${Date.now()}`,
      session_name: `Scenario ${scenarios.length + 1}`,
      created_at: new Date().toISOString(),
      system_id: selectedSystem.system_id,
      position: deploymentPoint,
      antenna_height_m: selectedSystem.antenna_height_m,
      environment_type: environmentType,
      reliability_percent: reliabilityPercent,
      success_rate_percent: analysisStats.success_rate_percent,
      median_margin_db: analysisStats.median_margin_db,
      confidence: analysisStats.success_rate_percent >= 70 ? 'high' : analysisStats.success_rate_percent >= 50 ? 'medium' : 'low',
    };
    addScenario(scenario);
  }

  const sorted = sortedBySuccessRate();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">
          Scenarios ({scenarios.length})
        </h3>
        <Tooltip content="Save current analysis as a scenario for comparison">
          <button
            className="text-[10px] px-2 py-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 disabled:opacity-40"
            onClick={handleSave}
            disabled={!canSave}
          >
            Save Current
          </button>
        </Tooltip>
      </div>

      {sorted.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-4">
          No saved scenarios. Run a Module 3 analysis and save it.
        </p>
      ) : (
        <div className="space-y-1">
          {sorted.map((scen, idx) => (
            <ScenarioCard
              key={scen.scenario_id}
              scenario={scen}
              rank={idx + 1}
              onRemove={() => removeScenario(scen.scenario_id)}
            />
          ))}
        </div>
      )}

      {/* Comparison table */}
      {sorted.length >= 2 && <ComparisonTable scenarios={sorted} />}
    </div>
  );
}

function ScenarioCard({
  scenario,
  rank,
  onRemove,
}: {
  scenario: Scenario;
  rank: number;
  onRemove: () => void;
}) {
  const coordinateFormat = useUISettingsStore((s) => s.coordinateFormat);
  const successColor =
    scenario.success_rate_percent >= 70
      ? 'text-green-600'
      : scenario.success_rate_percent >= 50
        ? 'text-amber-600'
        : 'text-red-600';

  return (
    <div className="p-2 rounded border border-slate-100 hover:border-slate-300">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-bold text-slate-400">#{rank}</span>
        <span className="text-xs font-medium text-slate-700 flex-1 truncate">
          {scenario.session_name}
        </span>
        <span className={`text-xs font-bold ${successColor}`}>
          {scenario.success_rate_percent.toFixed(1)}%
        </span>
        <Tooltip content="Remove this scenario" position="left">
          <button
            className="text-[10px] text-slate-400 hover:text-red-500"
            onClick={onRemove}
          >
            &times;
          </button>
        </Tooltip>
      </div>
      <div className="text-[10px] text-slate-400 mt-0.5 pl-5">
        Margin: {scenario.median_margin_db >= 0 ? '+' : ''}
        {scenario.median_margin_db.toFixed(1)} dB ·{' '}
        {scenario.environment_type} · {scenario.reliability_percent}%
      </div>
      <div className="text-[10px] text-slate-400 pl-5">
        Position: {formatCoordinate(scenario.position.lat, scenario.position.lng, coordinateFormat)}
      </div>
    </div>
  );
}

function ComparisonTable({ scenarios }: { scenarios: Scenario[] }) {
  return (
    <div className="mt-3">
      <div className="text-xs font-medium text-slate-600 mb-1">Comparison</div>
      <div className="overflow-x-auto">
        <table className="w-full text-[10px]">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="text-left text-slate-500 py-1 pr-2">#</th>
              <th className="text-left text-slate-500 py-1 pr-2">Name</th>
              <th className="text-right text-slate-500 py-1 pr-2">Success</th>
              <th className="text-right text-slate-500 py-1">Margin</th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map((s, i) => (
              <tr key={s.scenario_id} className="border-b border-slate-50">
                <td className="py-1 pr-2 text-slate-400">{i + 1}</td>
                <td className="py-1 pr-2 truncate max-w-20">
                  {s.session_name}
                </td>
                <td className="py-1 pr-2 text-right">
                  {s.success_rate_percent.toFixed(1)}%
                </td>
                <td className="py-1 text-right">
                  {s.median_margin_db >= 0 ? '+' : ''}
                  {s.median_margin_db.toFixed(1)} dB
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
