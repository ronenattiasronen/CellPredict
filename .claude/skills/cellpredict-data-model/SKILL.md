---
name: cellpredict-data-model
description: >
  CellPredict TypeScript data model, interfaces, types, and enums.
  Use when creating or modifying any TypeScript types, interfaces, stores,
  or data structures. Also use when building forms, tables, or any component
  that displays or accepts cell/system/session data.
---

# CellPredict Data Model — TypeScript Reference

## Core Enums

```typescript
type NetworkOperator = "Cellcom" | "Partner" | "Pelephone" | "Other";
type Technology = "2G" | "3G" | "4G" | "5G";
type EnvironmentType = "dense_urban" | "urban" | "suburban" | "rural";
type PredictionType = "serving_cell" | "reverse_positioning" | "comparison" | "multi_tech";
type HeatmapProfile = "detailed" | "binary" | "threshold";
type ConfidenceLevel = "high" | "medium" | "low";
type DecisionResult = "SUCCESS" | "PARTIAL" | "FAILURE";
type ReliabilityLevel = 50 | 75 | 90 | 95 | 99;
```

## Fade Margin Lookup
```typescript
const FADE_MARGIN_TABLE: Record<ReliabilityLevel, number> = {
  50: 0,
  75: 5,
  90: 8,   // DEFAULT
  95: 12,
  99: 16,
};
```

## Cell / Antenna Site
```typescript
interface Cell {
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
```

## Sector
```typescript
interface Sector {
  sector_id: string;
  azimuth_deg: number;           // 0-360
  beamwidth_deg: number;         // typically 65
  vertical_beamwidth_deg: number; // typically 7
  tx_power_dbm?: number;         // if different from cell
  frequency_mhz?: number;        // if different from cell
  technology?: Technology;        // if different from cell
}
```

## System Profile (CSS / Geolocation System)
```typescript
interface SystemProfile {
  system_id: string;
  name: string;
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  antenna_height_m: number;      // typically 1.5-3m
  frequency_mhz: number;
  technology: Technology;
  beamwidth_deg: number;         // 360 for omni
  azimuth_deg: number | null;    // null if omni
  qhyst_db: number;
  sensitivity_dbm: number;
  additional_losses_db: number;
}
```

## Prediction Session
```typescript
interface PredictionSession {
  session_id: string;
  created_at: string;            // ISO datetime
  session_name: string;
  prediction_type: PredictionType;
  technology_filter: Technology;
  polygon: GeoJSON.Polygon;
  grid_resolution_m: number;     // default 50
  target_point?: GeoJSON.Point;
  system_positions?: GeoJSON.Point[];
  selected_system_id?: string;
  environment_type: EnvironmentType;  // default "urban"
  fade_margin_db: number;        // default 8
  reliability_percent: ReliabilityLevel; // default 90
  heatmap_profile: HeatmapProfile;     // default "detailed"
  results?: PredictionResults;
  statistics?: AnalysisStatistics;
  confidence_summary?: ConfidenceSummary;
}
```

## Prediction Results (per grid point)
```typescript
interface GridPointResult {
  lat: number;
  lng: number;
  serving_cell_id: string;
  serving_cell_rss_dbm: number;
  system_rss_dbm?: number;
  decision_result?: DecisionResult;
  margin_db?: number;
  confidence: ConfidenceLevel;
  confidence_notes: string[];
  neighboring_cells: Array<{
    cell_id: string;
    rss_dbm: number;
    distance_km: number;
  }>;
}
```

## Analysis Statistics
```typescript
interface AnalysisStatistics {
  success_rate_percent: number;
  median_margin_db: number;
  p5_margin_db: number;
  p95_margin_db: number;
  area_breakdown: {
    excellent_percent: number;   // margin > 10 dB
    good_percent: number;        // 5-10 dB
    marginal_percent: number;    // 0-5 dB
    partial_percent: number;     // power only
    failure_percent: number;     // < 0 dB
  };
}
```

## Scenario
```typescript
interface Scenario {
  scenario_id: string;
  session_name: string;
  created_at: string;
  system_id: string;
  position: GeoJSON.Point;
  antenna_height_m: number;
  environment_type: EnvironmentType;
  reliability_percent: ReliabilityLevel;
  success_rate_percent: number;
  median_margin_db: number;
  confidence: ConfidenceLevel;
}
```

## Confidence
```typescript
interface ConfidenceSummary {
  overall: ConfidenceLevel;
  checks: ConfidenceCheck[];
}

interface ConfidenceCheck {
  parameter: string;
  value: number;
  valid_range: { min: number; max: number };
  level: ConfidenceLevel;
  message: string;
}
```

## Color Profile Definitions
```typescript
// Detailed (Module 1 — RSS)
const DETAILED_RSS_COLORS = [
  { min: -65,  max: Infinity, color: "#006400", label: "Excellent" },
  { min: -75,  max: -65,      color: "#00AA00", label: "Good" },
  { min: -85,  max: -75,      color: "#FFD700", label: "Fair" },
  { min: -95,  max: -85,      color: "#FF8C00", label: "Weak" },
  { min: -105, max: -95,      color: "#FF0000", label: "Poor" },
  { min: -Infinity, max: -105, color: "#808080", label: "No coverage" },
];

// Detailed (Module 3 — Decision margin)
const DETAILED_DECISION_COLORS = [
  { min: 10,  max: Infinity, color: "#006400", label: "Excellent" },
  { min: 5,   max: 10,       color: "#00AA00", label: "Good" },
  { min: 0,   max: 5,        color: "#FFD700", label: "Marginal" },
  // Orange for PARTIAL, Red for FAILURE (separate logic)
];
```
