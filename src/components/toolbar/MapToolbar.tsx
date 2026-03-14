import { useState, useRef, useEffect } from 'react';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { Tooltip } from '../ui/Tooltip.js';
import { COORD_FORMATS, formatCoordinate } from '../../utils/coordinateConverter.js';
import type { CoordFormat } from '../../utils/coordinateConverter.js';
import type { AnalysisLayer, EnvironmentType, HeatmapProfile, ReliabilityLevel, TargetPoint, DeploymentPoint, NamedPolygon } from '../../models/types.js';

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
    coordinateFormat,
    toggleSectors,
    toggleConfidenceBadges,
    setEnvironmentType,
    setReliabilityPercent,
    setHeatmapProfile,
    setCoordinateFormat,
  } = useUISettingsStore();

  const { isDrawing, setIsDrawing, clickMode, setClickMode, activePolygonId, removePolygon } =
    useMapInteractionStore();

  // Layers dropdown state
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const layerPanelRef = useRef<HTMLDivElement>(null);
  const layers = useMapInteractionStore((s) => s.layers);
  const activeLayerId = useMapInteractionStore((s) => s.activeLayerId);
  const visibleCount = layers.filter((l) => l.visible).length;

  // Points dropdown state
  const [showPointsPanel, setShowPointsPanel] = useState(false);
  const pointsPanelRef = useRef<HTMLDivElement>(null);
  const targetPoints = useMapInteractionStore((s) => s.targetPoints);
  const activeTargetId = useMapInteractionStore((s) => s.activeTargetId);
  const deploymentPoints = useMapInteractionStore((s) => s.deploymentPoints);
  const activeDeploymentId = useMapInteractionStore((s) => s.activeDeploymentId);
  const polygons = useMapInteractionStore((s) => s.polygons);
  const pointsTotalCount = targetPoints.length + deploymentPoints.length + polygons.length;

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

  // Close points panel on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        pointsPanelRef.current &&
        !pointsPanelRef.current.contains(e.target as Node)
      ) {
        setShowPointsPanel(false);
      }
    }
    if (showPointsPanel) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showPointsPanel]);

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
            if (activePolygonId) {
              removePolygon(activePolygonId);
            }
          }}
          tooltip="Remove active polygon from the map"
          disabled={!activePolygonId}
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

        {/* Points dropdown */}
        <div className="relative" ref={pointsPanelRef}>
          <ToolbarButton
            active={showPointsPanel}
            onClick={() => setShowPointsPanel(!showPointsPanel)}
            tooltip="View and manage target points, deployments, and polygons"
          >
            Points{pointsTotalCount > 0 ? ` (${pointsTotalCount})` : ''}
          </ToolbarButton>

          {showPointsPanel && (
            <div className="absolute top-full right-0 mt-1 bg-slate-800 border border-slate-600 rounded shadow-lg z-50 min-w-64">
              {/* Targets section */}
              <div className="px-3 py-1.5 border-b border-slate-600">
                <span className="text-xs font-medium text-slate-300">
                  Targets ({targetPoints.length})
                </span>
              </div>
              {targetPoints.length === 0 ? (
                <div className="px-3 py-2 text-[10px] text-slate-500 border-b border-slate-600">
                  No targets placed.
                </div>
              ) : (
                <div className="max-h-32 overflow-y-auto border-b border-slate-600">
                  {targetPoints.map((t) => (
                    <TargetRow
                      key={t.id}
                      target={t}
                      isActive={t.id === activeTargetId}
                      coordinateFormat={coordinateFormat}
                    />
                  ))}
                </div>
              )}

              {/* Deployments section */}
              <div className="px-3 py-1.5 border-b border-slate-600">
                <span className="text-xs font-medium text-slate-300">
                  Deployments ({deploymentPoints.length})
                </span>
              </div>
              {deploymentPoints.length === 0 ? (
                <div className="px-3 py-2 text-[10px] text-slate-500 border-b border-slate-600">
                  No deployments placed.
                </div>
              ) : (
                <div className="max-h-32 overflow-y-auto border-b border-slate-600">
                  {deploymentPoints.map((d) => (
                    <DeploymentRow
                      key={d.id}
                      deployment={d}
                      isActive={d.id === activeDeploymentId}
                      coordinateFormat={coordinateFormat}
                    />
                  ))}
                </div>
              )}

              {/* Polygons section */}
              <div className="px-3 py-1.5 border-b border-slate-600">
                <span className="text-xs font-medium text-slate-300">
                  Polygons ({polygons.length})
                </span>
              </div>
              {polygons.length === 0 ? (
                <div className="px-3 py-2 text-[10px] text-slate-500">
                  No polygons drawn.
                </div>
              ) : (
                <div className="max-h-32 overflow-y-auto">
                  {polygons.map((p) => (
                    <PolygonRow
                      key={p.id}
                      polygon={p}
                      isActive={p.id === activePolygonId}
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
          value={coordinateFormat}
          options={COORD_FORMATS.map((f) => ({ value: f.value, label: f.value }))}
          onChange={(v) => setCoordinateFormat(v as CoordFormat)}
          tooltip="Coordinate display format (applies globally)"
        />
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

function TargetRow({
  target,
  isActive,
  coordinateFormat,
}: {
  target: TargetPoint;
  isActive: boolean;
  coordinateFormat: CoordFormat;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs hover:bg-slate-700 cursor-pointer
        ${isActive ? 'bg-slate-700' : ''}`}
      onClick={() =>
        useMapInteractionStore.getState().setActiveTargetId(target.id)
      }
    >
      {/* Visibility toggle */}
      <Tooltip content={target.visible ? 'Hide target' : 'Show target'} position="right">
        <button
          className={`w-4 h-4 flex items-center justify-center rounded text-[10px] shrink-0
            ${target.visible ? 'text-red-400' : 'text-slate-500'}`}
          onClick={(e) => {
            e.stopPropagation();
            useMapInteractionStore
              .getState()
              .toggleTargetVisibility(target.id);
          }}
        >
          {target.visible ? '●' : '○'}
        </button>
      </Tooltip>

      {/* Active indicator */}
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isActive ? 'bg-red-400' : 'bg-transparent'
        }`}
      />

      {/* Label */}
      <span className="text-red-300 font-medium shrink-0">{target.label}</span>

      {/* Coordinates */}
      <span className="text-slate-400 flex-1 truncate text-[10px]">
        {formatCoordinate(target.lat, target.lng, coordinateFormat)}
      </span>
    </div>
  );
}

function DeploymentRow({
  deployment,
  isActive,
  coordinateFormat,
}: {
  deployment: DeploymentPoint;
  isActive: boolean;
  coordinateFormat: CoordFormat;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs hover:bg-slate-700 cursor-pointer
        ${isActive ? 'bg-slate-700' : ''}`}
      onClick={() =>
        useMapInteractionStore.getState().setActiveDeploymentId(deployment.id)
      }
    >
      {/* Visibility toggle */}
      <Tooltip content={deployment.visible ? 'Hide deployment' : 'Show deployment'} position="right">
        <button
          className={`w-4 h-4 flex items-center justify-center rounded text-[10px] shrink-0
            ${deployment.visible ? 'text-green-400' : 'text-slate-500'}`}
          onClick={(e) => {
            e.stopPropagation();
            useMapInteractionStore
              .getState()
              .toggleDeploymentVisibility(deployment.id);
          }}
        >
          {deployment.visible ? '●' : '○'}
        </button>
      </Tooltip>

      {/* Active indicator */}
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isActive ? 'bg-green-400' : 'bg-transparent'
        }`}
      />

      {/* Label */}
      <span className="text-green-300 font-medium shrink-0">{deployment.label}</span>

      {/* Coordinates */}
      <span className="text-slate-400 flex-1 truncate text-[10px]">
        {formatCoordinate(deployment.lat, deployment.lng, coordinateFormat)}
      </span>
    </div>
  );
}

function PolygonRow({
  polygon,
  isActive,
}: {
  polygon: NamedPolygon;
  isActive: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs hover:bg-slate-700 cursor-pointer
        ${isActive ? 'bg-slate-700' : ''}`}
      onClick={() =>
        useMapInteractionStore.getState().setActivePolygonId(polygon.id)
      }
    >
      {/* Visibility toggle */}
      <Tooltip content={polygon.visible ? 'Hide polygon' : 'Show polygon'} position="right">
        <button
          className={`w-4 h-4 flex items-center justify-center rounded text-[10px] shrink-0
            ${polygon.visible ? 'text-blue-400' : 'text-slate-500'}`}
          onClick={(e) => {
            e.stopPropagation();
            useMapInteractionStore
              .getState()
              .togglePolygonVisibility(polygon.id);
          }}
        >
          {polygon.visible ? '●' : '○'}
        </button>
      </Tooltip>

      {/* Color dot */}
      <span
        className="w-3 h-3 rounded-full shrink-0"
        style={{ backgroundColor: polygon.color }}
      />

      {/* Active indicator */}
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isActive ? 'bg-blue-400' : 'bg-transparent'
        }`}
      />

      {/* Name */}
      <span className="text-slate-300 flex-1 truncate">{polygon.name}</span>

      {/* Delete */}
      <Tooltip content="Remove polygon" position="left">
        <button
          className="text-slate-500 hover:text-red-400 text-sm shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            useMapInteractionStore.getState().removePolygon(polygon.id);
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
  disabled,
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  tooltip?: string;
  className?: string;
  disabled?: boolean;
}) {
  const btn = (
    <button
      className={`px-2 py-1 rounded text-xs font-medium transition-colors
        ${active ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}
        ${disabled ? 'opacity-40 cursor-not-allowed' : ''}
        ${className}`}
      onClick={onClick}
      disabled={disabled}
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
