import { useState, useRef, useEffect } from 'react';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { Tooltip } from '../ui/Tooltip.js';
import type { AnalysisLayer, EnvironmentType, HeatmapProfile, ReliabilityLevel } from '../../models/types.js';

const ENV_OPTIONS: { value: EnvironmentType; label: string }[] = [
  { value: 'dense_urban', label: 'Dense Urban' },
  { value: 'urban', label: 'Urban' },
  { value: 'suburban', label: 'Suburban' },
  { value: 'rural', label: 'Rural' },
];

const RELIABILITY_OPTIONS: { value: ReliabilityLevel; label: string }[] = [
  { value: 50, label: '50%' },
  { value: 75, label: '75%' },
  { value: 90, label: '90%' },
  { value: 95, label: '95%' },
  { value: 99, label: '99%' },
];

const PROFILE_OPTIONS: { value: HeatmapProfile; label: string }[] = [
  { value: 'detailed', label: 'Detailed' },
  { value: 'binary', label: 'Binary' },
  { value: 'threshold', label: 'Threshold' },
];

export function MapToolbar() {
  const {
    showSectors,
    showConfidenceBadges,
    environmentType,
    reliabilityPercent,
    heatmapProfile,
    toggleSectors,
    toggleConfidenceBadges,
    setEnvironmentType,
    setReliabilityPercent,
    setHeatmapProfile,
  } = useUISettingsStore();

  const { isDrawing, setIsDrawing, setPolygon, clickMode, setClickMode } =
    useMapInteractionStore();

  // Layers dropdown state
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const layerPanelRef = useRef<HTMLDivElement>(null);
  const layers = useMapInteractionStore((s) => s.layers);
  const activeLayerId = useMapInteractionStore((s) => s.activeLayerId);
  const visibleCount = layers.filter((l) => l.visible).length;

  // Close layer panel on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        layerPanelRef.current &&
        !layerPanelRef.current.contains(e.target as Node)
      ) {
        setShowLayerPanel(false);
      }
    }
    if (showLayerPanel) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showLayerPanel]);

  return (
    <div className="flex items-center gap-2 text-xs">
      {/* Drawing controls */}
      <div className="flex items-center gap-1 border-r border-slate-600 pr-2">
        <ToolbarButton
          active={isDrawing}
          onClick={() => {
            if (isDrawing) {
              setIsDrawing(false);
            } else {
              setIsDrawing(true);
            }
          }}
          tooltip="Draw analysis area polygon on the map"
        >
          Polygon
        </ToolbarButton>
        <ToolbarButton
          onClick={() => {
            setPolygon(null);
          }}
          tooltip="Remove drawn polygon from the map"
        >
          Clear
        </ToolbarButton>
      </div>

      {/* Place markers */}
      <div className="flex items-center gap-1 border-r border-slate-600 pr-2">
        <ToolbarButton
          active={clickMode === 'target'}
          onClick={() =>
            setClickMode(clickMode === 'target' ? null : 'target')
          }
          tooltip="Click map to place a target point for analysis"
          className="text-red-400"
        >
          Target
        </ToolbarButton>
        <ToolbarButton
          active={clickMode === 'deployment'}
          onClick={() =>
            setClickMode(clickMode === 'deployment' ? null : 'deployment')
          }
          tooltip="Click map to set CSS deployment location"
          className="text-green-400"
        >
          Deploy
        </ToolbarButton>
      </div>

      {/* Layer toggles */}
      <div className="flex items-center gap-1 border-r border-slate-600 pr-2">
        <ToolbarToggle
          active={showSectors}
          onClick={toggleSectors}
          tooltip="Show/hide cell sector antenna patterns"
        >
          Sectors
        </ToolbarToggle>

        {/* Layers dropdown */}
        <div className="relative" ref={layerPanelRef}>
          <ToolbarButton
            active={showLayerPanel}
            onClick={() => setShowLayerPanel(!showLayerPanel)}
            tooltip="View and manage analysis result layers"
          >
            Layers{layers.length > 0 ? ` (${visibleCount})` : ''}
          </ToolbarButton>

          {showLayerPanel && (
            <div className="absolute top-full right-0 mt-1 bg-slate-800 border border-slate-600 rounded shadow-lg z-50 min-w-56">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-600">
                <span className="text-xs font-medium text-slate-300">
                  Layers
                </span>
                {layers.length > 0 && (
                  <Tooltip content="Remove all analysis layers" position="bottom">
                    <button
                      className="text-[10px] text-slate-400 hover:text-red-400"
                      onClick={() =>
                        useMapInteractionStore.getState().clearAllLayers()
                      }
                    >
                      Clear All
                    </button>
                  </Tooltip>
                )}
              </div>
              {layers.length === 0 ? (
                <div className="px-3 py-2 text-[10px] text-slate-500">
                  No layers. Run an analysis.
                </div>
              ) : (
                <div className="max-h-48 overflow-y-auto">
                  {layers.map((layer) => (
                    <LayerRow
                      key={layer.id}
                      layer={layer}
                      isActive={layer.id === activeLayerId}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <ToolbarToggle
          active={showConfidenceBadges}
          onClick={toggleConfidenceBadges}
          tooltip="Show/hide confidence level indicators on map"
        >
          Conf
        </ToolbarToggle>
      </div>

      {/* Selectors */}
      <div className="flex items-center gap-1">
        <ToolbarSelect
          value={environmentType}
          options={ENV_OPTIONS}
          onChange={(v) => setEnvironmentType(v as EnvironmentType)}
          tooltip="Propagation environment: affects path loss calculation"
        />
        <ToolbarSelect
          value={String(reliabilityPercent)}
          options={RELIABILITY_OPTIONS.map((o) => ({
            value: String(o.value),
            label: o.label,
          }))}
          onChange={(v) => setReliabilityPercent(Number(v) as ReliabilityLevel)}
          tooltip="Coverage reliability percentage for fade margin"
        />
        <ToolbarSelect
          value={heatmapProfile}
          options={PROFILE_OPTIONS}
          onChange={(v) => setHeatmapProfile(v as HeatmapProfile)}
          tooltip="Heatmap color scheme: detailed, binary, or threshold"
        />
      </div>
    </div>
  );
}

// --- Sub-components ---

function LayerRow({
  layer,
  isActive,
}: {
  layer: AnalysisLayer;
  isActive: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs hover:bg-slate-700 cursor-pointer
        ${isActive ? 'bg-slate-700' : ''}`}
      onClick={() =>
        useMapInteractionStore.getState().setActiveLayerId(layer.id)
      }
    >
      {/* Visibility toggle */}
      <Tooltip content={layer.visible ? 'Hide this layer' : 'Show this layer'} position="right">
        <button
          className={`w-4 h-4 flex items-center justify-center rounded text-[10px] shrink-0
            ${layer.visible ? 'text-blue-400' : 'text-slate-500'}`}
          onClick={(e) => {
            e.stopPropagation();
            useMapInteractionStore
              .getState()
              .toggleLayerVisibility(layer.id);
          }}
        >
          {layer.visible ? '●' : '○'}
        </button>
      </Tooltip>

      {/* Active indicator */}
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isActive ? 'bg-blue-400' : 'bg-transparent'
        }`}
      />

      {/* Layer name */}
      <span className="text-slate-300 flex-1 truncate">{layer.name}</span>

      {/* Delete */}
      <Tooltip content="Remove this layer" position="left">
        <button
          className="text-slate-500 hover:text-red-400 text-sm shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            useMapInteractionStore.getState().removeLayer(layer.id);
          }}
        >
          ×
        </button>
      </Tooltip>
    </div>
  );
}

function ToolbarButton({
  children,
  active,
  onClick,
  tooltip,
  className = '',
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  tooltip?: string;
  className?: string;
}) {
  const btn = (
    <button
      className={`px-2 py-1 rounded text-xs font-medium transition-colors
        ${active ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}
        ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );

  if (tooltip) {
    return <Tooltip content={tooltip} position="bottom">{btn}</Tooltip>;
  }
  return btn;
}

function ToolbarToggle({
  children,
  active,
  onClick,
  tooltip,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  tooltip?: string;
}) {
  const btn = (
    <button
      className={`px-2 py-1 rounded text-xs font-medium transition-colors
        ${active ? 'bg-slate-600 text-white' : 'bg-slate-700 text-slate-500 hover:bg-slate-600'}`}
      onClick={onClick}
    >
      {children}
    </button>
  );

  if (tooltip) {
    return <Tooltip content={tooltip} position="bottom">{btn}</Tooltip>;
  }
  return btn;
}

function ToolbarSelect({
  value,
  options,
  onChange,
  tooltip,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  tooltip?: string;
}) {
  const sel = (
    <select
      className="bg-slate-700 text-slate-300 text-xs rounded px-1 py-1 border-none outline-none cursor-pointer"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  if (tooltip) {
    return <Tooltip content={tooltip} position="bottom">{sel}</Tooltip>;
  }
  return sel;
}
