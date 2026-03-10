// ============================================================
// CellPredict — Core Data Model
// ============================================================

// --- Enums & Type Aliases ---

export type NetworkOperator = 'Cellcom' | 'Partner' | 'Pelephone' | 'Other';

export type Technology = '2G' | '3G' | '4G' | '5G';

export type EnvironmentType = 'dense_urban' | 'urban' | 'suburban' | 'rural';

export type PredictionType =
  | 'serving_cell'
  | 'reverse_positioning'
  | 'comparison'
  | 'multi_tech';

export type HeatmapProfile = 'detailed' | 'binary' | 'threshold';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type DecisionResult = 'SUCCESS' | 'PARTIAL' | 'FAILURE';

export type ReliabilityLevel = 50 | 75 | 90 | 95 | 99;

// --- Geo Types (lightweight, no GeoJSON dependency) ---

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface GeoPolygon {
  /** Array of coordinate rings. First ring is outer boundary.
   *  Each ring is an array of [lng, lat] pairs (GeoJSON convention). */
  coordinates: number[][][];
}

// --- Target Points (multiple) ---

export interface TargetPoint {
  id: string;
  label: string; // auto-generated: "T1", "T2", ...
  lat: number;
  lng: number;
}

// --- Analysis Layers ---

export type AnalysisModuleType = 'module1' | 'module2' | 'module3';

export interface AnalysisLayer {
  id: string;
  name: string; // "Best Server Map", "Comparison (T1)"
  moduleType: AnalysisModuleType;
  results: GridPointResult[];
  stats: AnalysisStatistics | null;
  visible: boolean;
  createdAt: number; // Date.now()
  targetLabel?: string; // which target was used, if any
}

// --- Data Structures ---

export interface Sector {
  sector_id: string;
  azimuth_deg: number; // 0-360
  beamwidth_deg: number; // typically 65
  vertical_beamwidth_deg: number; // typically 7
  tx_power_dbm?: number; // if different from cell
  frequency_mhz?: number; // if different from cell
  technology?: Technology; // if different from cell
}

export interface Cell {
  cell_id: string;
  name: string;
  latitude: number;
  longitude: number;
  network: NetworkOperator;
  technology: Technology;
  frequency_mhz: number;
  antenna_height_m: number;
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  mechanical_tilt: number;
  electrical_tilt: number;
  sectors: Sector[];
  qhyst_db: number;
  qrxlevmin_dbm: number;
  additional_info?: Record<string, unknown>;
}

export interface SystemProfile {
  system_id: string;
  name: string;
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  antenna_height_m: number; // typically 1.5-3m
  frequency_mhz: number;
  technology: Technology;
  beamwidth_deg: number; // 360 for omni
  azimuth_deg: number | null; // null if omni
  qhyst_db: number;
  sensitivity_dbm: number;
  additional_losses_db: number;

  // Advanced parameters (optional — used when provided, defaults applied otherwise)
  mechanical_tilt_deg?: number;
  electrical_tilt_deg?: number;
  vertical_beamwidth_deg?: number;
  cable_loss_db?: number;
  bandwidth_mhz?: number;
  mimo_config?: '1x1' | '2x2' | '4x4';
  qrxlevmin_dbm?: number;
  diversity_gain_db?: number;
}

// --- Confidence ---

export interface ConfidenceCheck {
  parameter: string;
  value: number;
  valid_range: { min: number; max: number };
  level: ConfidenceLevel;
  message: string;
}

export interface ConfidenceSummary {
  overall: ConfidenceLevel;
  checks: ConfidenceCheck[];
}

// --- Prediction Results ---

export interface NeighboringCell {
  cell_id: string;
  sector_id: string;
  rss_dbm: number;
  distance_km: number;
}

export interface GridPointResult {
  lat: number;
  lng: number;
  serving_cell_id: string;
  serving_sector_id: string;
  serving_cell_rss_dbm: number;
  system_rss_dbm?: number;
  decision_result?: DecisionResult;
  margin_db?: number;
  confidence: ConfidenceLevel;
  confidence_notes: string[];
  neighboring_cells: NeighboringCell[];
}

export interface PredictionResults {
  grid_points: GridPointResult[];
  computed_at: string; // ISO datetime
}

// --- Statistics ---

export interface AreaBreakdown {
  excellent_percent: number; // margin > 10 dB
  good_percent: number; // 5-10 dB
  marginal_percent: number; // 0-5 dB
  partial_percent: number; // power only (PARTIAL result)
  failure_percent: number; // < 0 dB
}

export interface AnalysisStatistics {
  success_rate_percent: number;
  median_margin_db: number;
  p5_margin_db: number;
  p95_margin_db: number;
  area_breakdown: AreaBreakdown;
}

// --- Session ---

export interface PredictionSession {
  session_id: string;
  created_at: string; // ISO datetime
  session_name: string;
  prediction_type: PredictionType;
  technology_filter: Technology;
  polygon: GeoPolygon;
  grid_resolution_m: number; // default 50
  target_point?: GeoPoint;
  system_positions?: GeoPoint[];
  selected_system_id?: string;
  environment_type: EnvironmentType; // default "urban"
  fade_margin_db: number; // default 8
  reliability_percent: ReliabilityLevel; // default 90
  heatmap_profile: HeatmapProfile; // default "detailed"
  results?: PredictionResults;
  statistics?: AnalysisStatistics;
  confidence_summary?: ConfidenceSummary;
}

// --- Scenario ---

export interface Scenario {
  scenario_id: string;
  session_name: string;
  created_at: string;
  system_id: string;
  position: GeoPoint;
  antenna_height_m: number;
  environment_type: EnvironmentType;
  reliability_percent: ReliabilityLevel;
  success_rate_percent: number;
  median_margin_db: number;
  confidence: ConfidenceLevel;
}

// --- Buildings ---

export type BuildingMaterial = 'concrete' | 'glass' | 'wood' | 'mixed';

export interface Building {
  id: string;
  /** Coordinate ring as [lng, lat] pairs (GeoJSON convention) */
  polygon: number[][];
  /** Building height in meters */
  height_m: number;
  /** Number of floors (optional, informational) */
  floors?: number;
  /** Wall material affecting RF attenuation */
  material: BuildingMaterial;
  /** Display name */
  name?: string;
}

export interface BuildingLossResult {
  /** Total attenuation from building obstructions (dB) */
  totalLoss_db: number;
  /** Number of buildings intersecting the LoS ray */
  buildingsIntersected: number;
  /** True if path is clear (no building obstruction) */
  isLoS: boolean;
  /** Per-building breakdown */
  details: Array<{
    buildingId: string;
    loss_db: number;
    height_m: number;
  }>;
}

// --- Terrain / Elevation ---

export interface ElevationPoint {
  lat: number;
  lng: number;
  elevation_m: number;
}

export interface TerrainLossResult {
  /** Total diffraction loss from terrain obstructions (dB) */
  totalLoss_db: number;
  /** Number of terrain obstructions above the LoS + Fresnel clearance */
  obstructionCount: number;
  /** True if path is clear of terrain obstructions */
  isLoS: boolean;
  /** The dominant (maximum) Fresnel parameter nu */
  dominantNu: number;
  /** Height of the dominant obstruction above LoS line (meters) */
  dominantObstructionHeight_m: number;
  /** Distance from TX to the dominant obstruction (meters) */
  dominantObstructionDist_m: number;
}

// --- Color Profiles ---

export interface ColorBand {
  min: number;
  max: number;
  color: string;
  label: string;
}

// --- Propagation Result ---

export interface PathLossResult {
  pathLoss_dB: number;
  model: 'okumura-hata' | 'cost231' | 'fspl';
  confidenceChecks: ConfidenceCheck[];
}

export interface RSSResult {
  rss_dbm: number;
  rss_before_margin_dbm: number;
  pathLoss_dB: number;
  sectorGain_dB: number;
  fadeMargin_dB: number;
  model: 'okumura-hata' | 'cost231' | 'fspl';
  confidenceChecks: ConfidenceCheck[];
}

// --- Comparison Configuration ---

export interface ComparisonConfig {
  /** 2G: which cell rank to compare against (1-indexed: 1=strongest, 4=default) */
  cellRank2G: number;
  /** 3G/4G: require power condition for SUCCESS */
  requirePowerCondition: boolean;
  /** 3G/4G: require Qhyst condition for SUCCESS */
  requireQhystCondition: boolean;
}

// --- Decision Result Detail ---

export interface DecisionDetail {
  result: DecisionResult;
  margin_db: number; // positive = system wins, negative = system loses
  confidence_margin: ConfidenceLevel;
  conditions: {
    power: { met: boolean; description: string };
    qhyst?: { met: boolean; description: string };
  };
  technology: Technology;
}
