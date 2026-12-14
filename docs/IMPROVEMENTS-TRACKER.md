# CellPredict — Improvements Tracker

## Overview
Twenty-five improvements + bug fixes implemented across ten sessions. All 342 tests pass, typecheck clean, build succeeds.

---

## Improvement 1: Technology-Dependent Cell Parameters
**Status**: COMPLETE

### Tasks
- [x] Create `src/constants/technologyDefaults.ts`
- [x] Create `src/__tests__/constants/technologyDefaults.test.ts` (11 tests)
- [x] Modify `src/components/panels/AddCellForm.tsx`
- [x] Run tests — verified no regressions

### What changed
- New constants file with per-technology defaults (freq, power, gain, qhyst, usesQhyst)
- AddCellForm now hides Qhyst field for 2G, shows it for 3G/4G/5G
- Switching technology updates untouched fields to new defaults (smart defaults)
- 2G cells always get qhyst_db=0 on submit

---

## Improvement 2: CSV File Import UI
**Status**: COMPLETE

### Tasks
- [x] Create `src/components/panels/CSVImportModal.tsx`
- [x] Modify `src/components/panels/CellPanel.tsx` (add Import CSV button)
- [x] Run tests — verified no regressions

### What changed
- New CSVImportModal with file picker, parse preview, error/warning display, confirm import
- "Import CSV" button added to CellPanel (amber styling)
- "Download Template" button in the modal
- Always-append mode (imported cells added alongside existing)
- Reuses existing csvImportService.ts (14 tested parsing functions)

---

## Improvement 3: Explainability Tooltips
**Status**: COMPLETE

### Tasks
- [x] Create `src/components/ui/Tooltip.tsx`
- [x] Update `src/components/toolbar/MapToolbar.tsx`
- [x] Update `src/components/panels/CellPanel.tsx`
- [x] Update `src/components/panels/SystemPanel.tsx`
- [x] Update `src/components/panels/AnalysisPanel.tsx`
- [x] Update `src/components/panels/ResultsPanel.tsx`
- [x] Update `src/components/panels/ScenarioManager.tsx`
- [x] Update `src/components/panels/SidePanel.tsx`

### What changed
- New Tooltip component: pure CSS/React, 200ms delay, dark bg, immediate hide
- All toolbar buttons/toggles/selects: replaced `title=""` with `<Tooltip>`
- All panel buttons: wrapped with descriptive tooltips
- SidePanel tabs: each tab has an explanatory tooltip
- ~40+ interactive elements now have enhanced tooltips

---

## Final QA
- [x] `npm run typecheck` — zero new errors (also fixed 4 pre-existing TS errors)
- [x] `npm run test` — 175 tests pass (164 existing + 11 new)
- [x] `npm run build` — production build succeeds

---

## Files Created (4)
- `src/constants/technologyDefaults.ts`
- `src/__tests__/constants/technologyDefaults.test.ts`
- `src/components/ui/Tooltip.tsx`
- `src/components/panels/CSVImportModal.tsx`

## Files Modified (11)
- `src/components/panels/AddCellForm.tsx` (tech-dependent parameters)
- `src/components/panels/CellPanel.tsx` (Import CSV button + tooltips)
- `src/components/toolbar/MapToolbar.tsx` (tooltips)
- `src/components/panels/SystemPanel.tsx` (tooltips)
- `src/components/panels/AnalysisPanel.tsx` (tooltips)
- `src/components/panels/ResultsPanel.tsx` (tooltips)
- `src/components/panels/ScenarioManager.tsx` (tooltips)
- `src/components/panels/SidePanel.tsx` (tooltips)
- `src/components/map/HeatmapLayer.tsx` (fix pre-existing unused import)
- `src/components/map/DrawingTools.tsx` (fix pre-existing type cast)
- `src/stores/sessionStore.ts` (fix pre-existing unused import)
- `src/services/csvImportService.ts` (fix pre-existing unused variable)

---

# Session 2 — Six New Improvements

---

## Improvement 4: Fix Tooltip Clipping
**Status**: COMPLETE

### Tasks
- [x] Rewrite `src/components/ui/Tooltip.tsx` with React Portal + fixed positioning
- [x] Add viewport edge detection with auto-flip logic
- [x] Verify tooltips no longer clipped by toolbar or scroll containers

### What changed
- Tooltip popup now renders via `ReactDOM.createPortal()` into `document.body`
- Uses `position: fixed` with `getBoundingClientRect()` coordinates
- Auto-flips when tooltip would overflow viewport edges (top→bottom, left→right, etc.)
- z-index 10000 to float above all containers
- Kept existing API: `<Tooltip content="..." position="top|bottom|left|right">`

---

## Improvement 5: Export Cells to CSV
**Status**: COMPLETE

### Tasks
- [x] Add `exportCellsCSV()` to `src/services/exportService.ts`
- [x] Add "Export CSV" button to `src/components/panels/CellPanel.tsx`
- [x] Create `src/__tests__/services/exportCellsCSV.test.ts` (5 tests)
- [x] Round-trip test: export → import produces same cells

### What changed
- New `exportCellsCSV(cells)` function flattens sectors into sector1_*/sector2_*/sector3_* columns
- 26-column CSV format matching the import template from csvImportService
- Green "Export CSV" button in CellPanel (disabled when no cells loaded)
- Downloads as `cellpredict-cells-export.csv`

---

## Improvement 6: Fix Heatmap Empty Zones at High Resolution
**Status**: COMPLETE

### Tasks
- [x] Buffer polygon in `src/modules/grid/gridGenerator.ts` before point-in-polygon test
- [x] Add +1px overlap in `src/components/map/HeatmapLayers.tsx` for sub-pixel gap fix
- [x] Verify continuous heatmap at 25m resolution

### What changed
- `generateGrid()` now applies `turf.buffer(polygon, halfCellSize)` before filtering — captures edge points
- Canvas cell rendering uses `Math.ceil(w) + 1` and `Math.ceil(h) + 1` — prevents sub-pixel gaps
- Two-pronged fix eliminates both grid-boundary and canvas-rendering causes of empty zones

---

## Improvement 7: Bigger Sample Data with Dropdown Selector
**Status**: COMPLETE

### Tasks
- [x] Add `generateSampleCells()` to `src/constants/sampleData.ts` with seeded RNG
- [x] Replace "Load Sample" button with dropdown in `src/components/panels/CellPanel.tsx`
- [x] Create `src/__tests__/constants/sampleDataGenerator.test.ts` (10 tests)
- [x] Update `src/App.tsx` to use `generateSampleCells('small')` on first mount

### What changed
- New `generateSampleCells(size: 'small'|'medium'|'large')` with deterministic seeded PRNG (mulberry32, seed=42)
- Small (10): original SAMPLE_CELLS; Medium (~100): ~25 per tech; Large (~400): full distribution
- 2G ~100, 3G ~100, 4G ~150, 5G ~50 cells across Tel Aviv area
- Varied sector azimuths, 3 operators (Cellcom, Partner, Pelephone)
- Realistic per-technology parameter ranges (freq, height, power)
- Dropdown selector: Small / Medium / Large in CellPanel

---

## Improvement 8: Module 2 Heatmap Beyond Polygon
**Status**: COMPLETE

### Tasks
- [x] Add `generateExpandedGrid()` to `src/modules/grid/gridGenerator.ts`
- [x] Add `estimateMaxRange()` to `src/modules/propagation/rangeEstimator.ts`
- [x] Wire Module 2 in `src/components/panels/AnalysisPanel.tsx` to use expanded grid
- [x] Create `src/__tests__/modules/propagation/rangeEstimator.test.ts` (5 tests)

### What changed
- New `generateExpandedGrid(polygon, resolution_m, bufferKm)` generates rectangular grid over expanded bbox
- New `estimateMaxRange()` uses FSPL inversion to estimate max distance where RSS > sensitivity
- Module 2 heatmap now extends far beyond polygon boundary until coverage fades
- Module 1 unchanged (polygon-confined is correct for best server analysis)

---

## Improvement 9: Buildings Functionality
**Status**: COMPLETE

### Tasks
- [x] Add Building types to `src/models/types.ts`
- [x] Create `src/stores/buildingStore.ts` (Zustand CRUD + GeoJSON import + visibility)
- [x] Create `src/services/osmBuildingService.ts` (Overpass API client)
- [x] Create `src/modules/propagation/buildingLoss.ts` (RF obstruction loss)
- [x] Modify `src/modules/propagation/rssCalculator.ts` (add building_loss_db term)
- [x] Modify `src/modules/prediction/serving-cell/servingCellFinder.ts` (accept buildings)
- [x] Modify `src/modules/prediction/serving-cell/bestServerMap.ts` (thread buildings)
- [x] Modify `src/modules/prediction/reverse/reversePositioning.ts` (thread buildings)
- [x] Create `src/components/map/BuildingLayer.tsx` (2.5D canvas rendering)
- [x] Create `src/components/panels/BuildingsPanel.tsx` (UI panel)
- [x] Modify `src/components/panels/SidePanel.tsx` (add Buildings tab)
- [x] Modify `src/components/map/MapContainer.tsx` (add BuildingLayer)
- [x] Modify `src/components/panels/AnalysisPanel.tsx` (pass buildings to modules)
- [x] Modify `src/stores/uiSettingsStore.ts` (add 'buildings' tab type)
- [x] Create `src/__tests__/modules/propagation/buildingLoss.test.ts` (7 tests)
- [x] Verify all existing tests still pass

### What changed
- **Data Model:** Building interface with polygon, height, floors, material, name
- **Store:** buildingStore with CRUD, GeoJSON import, visibility toggle, drawing mode
- **OSM Service:** Fetch buildings from Overpass API with height/levels/material parsing
- **Building Loss:** Ray-polygon intersection via Turf.js, material-based attenuation (concrete=18dB, glass=10dB, wood=6dB, mixed=12dB), Fresnel zone clearance, +3dB per excess floor
- **RSS Integration:** Optional `building_loss_db` parameter (default 0) — backward compatible
- **Serving Cell:** Building loss calculated per cell-point pair, confidence notes for obstruction
- **2.5D Rendering:** Custom L.GridLayer canvas with footprint, walls, roof, isometric projection
- **UI:** BuildingsPanel with Import GeoJSON, Fetch from OSM, Clear, building list
- **Input Methods:** All three supported (manual draw, GeoJSON import, OSM auto-fetch)

---

## Session 2 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 202 tests pass (175 existing + 27 new)
- [x] `npm run build` — production build succeeds (767 KB)

---

## Session 2 — Files Created (10)
- `src/stores/buildingStore.ts`
- `src/services/osmBuildingService.ts`
- `src/modules/propagation/buildingLoss.ts`
- `src/modules/propagation/rangeEstimator.ts`
- `src/components/map/BuildingLayer.tsx`
- `src/components/panels/BuildingsPanel.tsx`
- `src/__tests__/modules/propagation/buildingLoss.test.ts`
- `src/__tests__/modules/propagation/rangeEstimator.test.ts`
- `src/__tests__/services/exportCellsCSV.test.ts`
- `src/__tests__/constants/sampleDataGenerator.test.ts`

## Session 2 — Files Modified (14)
- `src/components/ui/Tooltip.tsx` (portal + fixed positioning rewrite)
- `src/services/exportService.ts` (add exportCellsCSV)
- `src/components/panels/CellPanel.tsx` (Export CSV button + sample dropdown)
- `src/modules/grid/gridGenerator.ts` (polygon buffer + generateExpandedGrid)
- `src/components/map/HeatmapLayers.tsx` (+1px overlap fix)
- `src/constants/sampleData.ts` (generateSampleCells with seeded RNG)
- `src/components/panels/AnalysisPanel.tsx` (expanded grid for Module 2 + buildings)
- `src/models/types.ts` (Building interfaces)
- `src/modules/propagation/rssCalculator.ts` (building_loss_db parameter)
- `src/modules/prediction/serving-cell/servingCellFinder.ts` (buildings support)
- `src/modules/prediction/serving-cell/bestServerMap.ts` (buildings support)
- `src/modules/prediction/reverse/reversePositioning.ts` (buildings support)
- `src/components/panels/SidePanel.tsx` (Buildings tab)
- `src/components/map/MapContainer.tsx` (BuildingLayer)
- `src/stores/uiSettingsStore.ts` ('buildings' tab type)
- `src/App.tsx` (generateSampleCells on first mount)

---

# Session 3 — Five Bug Fixes

---

## Bug Fix 1 & 2: Cell Markers Not Updating on Map
**Status**: COMPLETE

### Problem
Clearing cells left ghost markers on the map. Loading sample cells (400) didn't update the map — only the original 10 markers persisted.

### Root Cause
Zustand selector pattern `useCellStore((s) => s.filteredCells)()` subscribed to the function reference (which never changes), not the returned data. Zustand never triggered a re-render.

### Fix
Changed to `useCellStore((s) => s.filteredCells())` — invoke inside the selector so Zustand sees the actual data change.

### Files Modified
- `src/components/map/CellMarkers.tsx` (line 91)
- `src/components/panels/AnalysisPanel.tsx` (lines 17-18)

---

## Bug Fix 3: Module 2 Unrealistic Giant Heatmap
**Status**: COMPLETE

### Problem
Module 2 produced a ~20 km rectangular heatmap with a perfectly symmetric circle. Mobile systems (1.5-3m antenna) should cover 2-4 km in urban, not 20 km.

### Root Cause (3 converging issues)
1. **FSPL fallback for low heights**: pathLossEngine fell back to FSPL (free-space) when hb < 10m, drastically underestimating urban path loss
2. **FSPL-based range estimation**: rangeEstimator used FSPL inversion → returned up to 20 km
3. **Grid too large**: 20 km buffer at 50m resolution → ~640K grid points

### Fix
- **pathLossEngine.ts**: New two-tier approach — FSPL for d < 200m (Hata not valid); clamped-Hata (hb=30m) + distance-dependent low-height penalty for d ≥ 200m with low antennas. Penalty: `6 * log10(30/hb) * (1 + d/5)` dB
- **rangeEstimator.ts**: Rewrote with binary search using full path loss engine + environment-specific caps (dense_urban: 3 km, urban: 5 km, suburban: 8 km, rural: 12 km)
- **Grid**: Automatically corrected — estimator returns ~2-4 km instead of 20 km → ~14K points instead of ~640K

### Files Modified
- `src/modules/propagation/pathLossEngine.ts` (clamped-Hata + penalty logic)
- `src/modules/propagation/rangeEstimator.ts` (binary search + env caps)
- `src/components/panels/AnalysisPanel.tsx` (pass antenna_height_m)

---

## Bug Fix 4: Results Tab Crash After Module 2
**Status**: COMPLETE

### Problem
Clicking Results tab after Module 2 analysis crashed the app with "Maximum call stack size exceeded".

### Root Cause
`Math.min(...rssValues)` with spread operator — the ~640K grid points exceeded JS call stack limit.

### Fix
Replaced `Math.min/max` spread with `reduce`-based alternatives (constant stack). Added module type awareness for correct RSS labels. Added empty array guard.

### Files Modified
- `src/components/panels/ResultsPanel.tsx` (QuickStats rewrite)

---

## Bug Fix 5: Building Interactivity & Map Connection
**Status**: COMPLETE

### Problem
Can't tell which building in the panel list corresponds to which on the map. No indication of building size. Unclear if analysis uses them.

### Fix
- **Selection state**: Added `selectedBuildingId` to buildingStore
- **Panel click**: Building list items clickable — selected item gets blue highlight, click toggles selection
- **Map highlight**: Selected building renders with bright blue border on roof
- **Labels**: Building name/height labels shown at zoom ≥ 17
- **Fly-to**: Map automatically flies to selected building centroid
- **Status text**: AnalysisPanel shows "X loaded (used in analysis)" for buildings

### Files Modified
- `src/stores/buildingStore.ts` (selectedBuildingId + setter)
- `src/components/panels/BuildingsPanel.tsx` (click handler, highlight)
- `src/components/map/BuildingLayer.tsx` (selection highlight, labels)
- `src/components/map/MapContainer.tsx` (add MapBuildingFlyHandler)

### Files Created
- `src/components/map/MapBuildingFlyHandler.tsx` (fly-to on selection)

---

## Session 3 — Test Updates
- Updated `pathLossEngine.test.ts`: Replaced 1 test with 4 new tests (clamped-Hata behavior)
- Rewrote `rangeEstimator.test.ts`: 6 tests (env caps, minimum, mobile system)
- Updated `rssCalculator.test.ts`: Replaced 1 test with 3 new tests (clamped-Hata for low height)

## Session 3 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 208 tests pass (202 original + 6 new)
- [x] `npm run build` — production build succeeds (770 KB)

---

## Session 3 — Files Created (1)
- `src/components/map/MapBuildingFlyHandler.tsx`

## Session 3 — Files Modified (10)
- `src/components/map/CellMarkers.tsx` (Zustand selector fix)
- `src/components/panels/AnalysisPanel.tsx` (Zustand fix + antenna_height_m + buildings status)
- `src/components/panels/ResultsPanel.tsx` (reduce-based min/max + module type)
- `src/modules/propagation/pathLossEngine.ts` (clamped-Hata + low-height penalty)
- `src/modules/propagation/rangeEstimator.ts` (binary search + env caps)
- `src/stores/buildingStore.ts` (selectedBuildingId)
- `src/components/panels/BuildingsPanel.tsx` (click handler, selection)
- `src/components/map/BuildingLayer.tsx` (highlight, labels)
- `src/components/map/MapContainer.tsx` (MapBuildingFlyHandler)
- `src/__tests__/modules/propagation/pathLossEngine.test.ts` (4 new tests)
- `src/__tests__/modules/propagation/rangeEstimator.test.ts` (rewritten, 6 tests)
- `src/__tests__/modules/propagation/rssCalculator.test.ts` (3 new tests)

---

# Session 4 — Five More Improvements

---

## Bug Fix 6 & 7: Sector Fans Not Clearing/Updating on Map
**Status**: COMPLETE

### Problem
Sector direction fans persisted after clearing cells and didn't update when loading new samples.

### Root Cause
Same Zustand selector bug as CellMarkers — `SectorFans.tsx` used `useCellStore((s) => s.filteredCells)()`.

### Fix
Added `useShallow` import, changed to `useCellStore(useShallow((s) => s.filteredCells()))`.

### Files Modified
- `src/components/map/SectorFans.tsx`

---

## Bug Fix 8: No Way to Erase Drawn Polygon on Map
**Status**: COMPLETE

### Problem
Users expected to interact with the polygon directly on the map to delete it.

### Fix
Added click handler on the rendered polygon. Clicking opens a Leaflet popup with a "Delete Polygon" button. Toolbar "Clear" button also still works.

### Files Modified
- `src/components/map/DrawingTools.tsx`

---

## Bug Fix 9: Grey/Black Squares Around Module 2 Heatmap
**Status**: COMPLETE

### Problem
Heatmap rendered all grid points including "no coverage" areas (<-105 dBm) as grey squares.

### Fix
Changed `getColorForValue()` to return `null` for the worst (last) color band. Existing `if (!color) continue` logic in heatmap renderers auto-skips these points.

### Files Modified
- `src/constants/heatmapColors.ts` (getColorForValue returns null for no-coverage)
- `src/components/map/HeatmapLayer.tsx` (null fallback for decision colors)
- `src/components/map/HeatmapLayers.tsx` (null fallback for decision colors)
- `src/services/kmlExporter.ts` (null fallback for getColorForValue calls)

---

## Bug Fix 10: Building Data Quality & Interaction
**Status**: COMPLETE

### Problem
- Many buildings had identical names (falling back to street name only)
- Only 50 buildings shown in panel; 581+ hidden behind "... and more"
- Buildings could only be selected from panel, not by clicking on map

### Fix
**5a — Better names:** OSM service now uses `housenumber + street` combo. Unnamed buildings get indexed names ("Building #1").
**5b — Full list:** Removed 50-item hard limit. Added search/filter box, "Show more" pagination (100 at a time), sequential numbering, expanded container.
**5c — Map click:** Added point-in-polygon click detection on map. Clicking a building on the map selects it (highlights + scrolls in panel).

### Files Modified
- `src/services/osmBuildingService.ts` (address-based naming + indexing)
- `src/stores/buildingStore.ts` (GeoJSON name extraction improvement)
- `src/components/panels/BuildingsPanel.tsx` (search, pagination, indexing)
- `src/components/map/BuildingLayer.tsx` (map click handler for selection)

---

## Session 4 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 208 tests pass
- [x] `npm run build` — production build succeeds (773 KB)

## Session 4 — Files Modified (9)
- `src/components/map/SectorFans.tsx` (useShallow selector fix)
- `src/components/map/DrawingTools.tsx` (click-to-delete polygon popup)
- `src/constants/heatmapColors.ts` (getColorForValue returns null for no-coverage)
- `src/components/map/HeatmapLayer.tsx` (null fallback)
- `src/components/map/HeatmapLayers.tsx` (null fallback)
- `src/services/kmlExporter.ts` (null fallback)
- `src/services/osmBuildingService.ts` (address-based naming)
- `src/stores/buildingStore.ts` (GeoJSON name extraction)
- `src/components/panels/BuildingsPanel.tsx` (search, pagination, map click)
- `src/components/map/BuildingLayer.tsx` (map click handler)

---

# Session 5 — Module 3 Fix: Meaningful Comparison Percentages

---

## Bug Fix 11: Module 3 Always Shows 100% or 0% Success
**Status**: COMPLETE

### Problem
Module 3 (System vs Cell Comparison) always returned either 100% or 0% success rate. Users couldn't meaningfully compare deployment positions because the result was always binary.

### Root Cause
`AnalysisPanel.tsx` called `runComparisonAtPoint()` once for a single target-deployment pair, wrapped the result in `[result]`, and computed statistics. With 1 element, statistics are always 0% or 100%.

### Design
Module 3 now iterates over every point in the Module 1 grid (which already contains serving cell data from Best Server Map analysis). At each grid point:
1. Reuses serving cell data from Module 1 (no recomputation)
2. Computes system RSS from the fixed deployment point to that grid point
3. Applies 2G/3G/4G decision rules

This produces hundreds of comparison results with meaningful, varying statistics.

### Fix
**New function `runComparisonFromModule1()`** in comparisonEngine.ts:
- Takes Module 1 results + deployment point + cells + system + params
- Iterates Module 1 grid, computing system RSS and applying decision rules per point
- Returns array of GridPointResult with decision outcomes

**Updated `runModule3` handler** in AnalysisPanel.tsx:
- Finds most recent Module 1 layer from store
- Feeds Module 1 results to `runComparisonFromModule1()`
- Also computes target-specific result for prominent display
- Produces meaningful statistics over 500+ grid points

**Prerequisite check:**
- Module 3 button disabled with tooltip "Run Module 1 first" when no Module 1 layer exists

**Target result highlight:**
- New `TargetResultHighlight` component in ResultsPanel.tsx
- Shows target-specific result prominently (decision, margin, RSS values) above grid statistics

### Files Modified
- `src/modules/prediction/comparison/comparisonEngine.ts` (new runComparisonFromModule1 function)
- `src/components/panels/AnalysisPanel.tsx` (rewritten runModule3 handler + prerequisite check)
- `src/components/panels/ResultsPanel.tsx` (TargetResultHighlight component)

### Files Created
- `src/__tests__/modules/prediction/comparison/comparisonEngine.test.ts` (11 tests)

---

## Session 5 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 219 tests pass (208 existing + 11 new)
- [x] `npm run build` — production build succeeds (776 KB)

## Session 5 — Files Created (1)
- `src/__tests__/modules/prediction/comparison/comparisonEngine.test.ts`

## Session 5 — Files Modified (3)
- `src/modules/prediction/comparison/comparisonEngine.ts` (runComparisonFromModule1)
- `src/components/panels/AnalysisPanel.tsx` (grid-based Module 3 + prerequisite)
- `src/components/panels/ResultsPanel.tsx` (TargetResultHighlight)

---

# Session 5b — Fix Unrealistic Margins (-362 dB)

---

## Bug Fix 12: Building Loss Accumulation + Low-Height Penalty Unbounded
**Status**: COMPLETE

### Problem
Module 3 produced physically impossible margins (median: -362.6 dB, P5: -594.8 dB). Real RF margins should be -100 to +30 dB. The 97.8% failure rate made Module 3 unusable.

### Root Cause A: Uncapped Building Loss (PRIMARY)
`buildingLoss.ts` summed attenuation for every building the LoS ray crosses, with no upper bound. In dense Tel Aviv with hundreds of OSM buildings: 20 concrete buildings × 18 dB = 360 dB total. In reality, after 3 concrete walls the signal is below noise floor.

### Root Cause B: Unbounded Low-Height Penalty (SECONDARY)
`pathLossEngine.ts` penalty formula `6 * log10(30/hb) * (1 + distance_km / 5)` grows linearly with distance without cap. The Hata model is only valid to 20 km.

### Fix
**Building loss cap (global, affects all modules):**
- Added `MAX_TOTAL_BUILDING_LOSS_DB = 60` constant (≈3-4 concrete buildings)
- Total building loss clamped to 60 dB via `Math.min()`
- Early loop termination when accumulated loss exceeds cap (performance)

**Low-height penalty cap:**
- Clamped penalty distance to 20 km: `Math.min(distance_km, 20)`
- Max penalty at 20 km for 2m antenna: 35.3 dB (realistic)

### Files Modified
- `src/modules/propagation/buildingLoss.ts` (cap + early termination)
- `src/modules/propagation/pathLossEngine.ts` (clamp penalty distance)
- `src/__tests__/modules/propagation/buildingLoss.test.ts` (+2 tests)
- `src/__tests__/modules/propagation/pathLossEngine.test.ts` (+2 tests)

---

## Session 5b — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 223 tests pass (219 existing + 4 new)
- [x] `npm run build` — production build succeeds (776 KB)

---

# Session 6 — Seven Improvements

---

## Task 1: Heatmap Polygon Clipping
**Status**: COMPLETE

### Problem
Module 1 heatmap colors extended beyond the polygon border — grid cells at boundary rendered beyond the line.

### Fix
Added canvas clipping path in `HeatmapCanvasLayer.createTile()`. Before drawing grid cells, the polygon coordinates are projected to tile-local pixel coordinates and used as a `ctx.clip()` path. Applied only to Module 1 and Module 3 layers (Module 2 intentionally extends beyond polygon).

### Files Modified
- `src/components/map/HeatmapLayers.tsx` (clipPolygon field, setData parameter, clip path rendering, useClipPolygon hook)

---

## Task 2: Grid Resolution Down to 5m
**Status**: COMPLETE

### Problem
Grid resolution slider minimum was 25m with 25m steps.

### Fix
Changed to discrete non-linear steps: 5, 10, 15, 20, 25, 50, 75, 100, 150-500 by 50. Added estimated grid point count display (uses turf.area / resolution²). Added amber performance warning when ≤10m and >5000 points.

### Files Modified
- `src/components/panels/AnalysisPanel.tsx` (GridResolutionSlider component with RESOLUTION_STEPS array)

---

## Task 3: Visible & Editable Comparison Logic
**Status**: COMPLETE

### Problem
Decision rules were hardcoded and invisible to users. 2G always compared against 4th cell, 3G/4G always required both power and Qhyst conditions.

### Fix
- New `ComparisonConfig` type with `cellRank2G`, `requirePowerCondition`, `requireQhystCondition`
- Made all decision functions accept optional config params (backward compatible)
- Added collapsible "Comparison Settings" UI in AnalysisPanel above Module 3 button
- 2G: dropdown to select 1st-6th strongest cell for comparison
- 3G/4G: checkboxes for power and Qhyst conditions
- Shows formula text: "System RSS > 4th strongest cell RSS"
- ResultsPanel shows decision condition details with ✓/✗ indicators

### Files Modified
- `src/models/types.ts` (ComparisonConfig interface)
- `src/constants/decisionThresholds.ts` (DEFAULT_COMPARISON_CONFIG)
- `src/modules/prediction/comparison/decisionRules.ts` (configurable params)
- `src/modules/prediction/comparison/comparisonEngine.ts` (pass config through)
- `src/stores/uiSettingsStore.ts` (comparisonConfig state + action)
- `src/components/panels/AnalysisPanel.tsx` (ComparisonSettings component)
- `src/components/panels/ResultsPanel.tsx` (decision logic display)

---

## Task 4: One-Time OSM Building Import for Israel
**Status**: COMPLETE

### Problem
Buildings had to be fetched manually each session via OSM.

### Fix
- IndexedDB schema bumped to v2 with `building_tiles` and `import_metadata` stores
- Tile-based storage: Israel divided into 0.1° tiles (~663 tiles)
- `buildingDbService.ts`: spatial queries by bounding box via tile keys
- `israelBuildingImporter.ts`: resumable import with 2.5s rate limiting, progress callbacks, abort support
- BuildingsPanel UI: "Import Israel Buildings" button with progress bar, tile/building counts, cancel button
- Supports resume after interruption (skips already-cached tiles)

### Files Created
- `src/services/buildingDbService.ts`
- `src/services/israelBuildingImporter.ts`

### Files Modified
- `src/services/storageService.ts` (v2 schema, BuildingTile/ImportMetadata types, new store exports)
- `src/components/panels/BuildingsPanel.tsx` (import UI section)

---

## Task 5: Module 2 Auto-Include Persistent Buildings
**Status**: COMPLETE

### Problem
Module 2 only used buildings from the current session's manual fetch.

### Fix
All three module runners (Module 1, 2, 3) now query IndexedDB for persistent buildings before computation. Merged with session buildings (dedup by ID). Building count displayed in status: "X session + Y from DB".

### Files Modified
- `src/components/panels/AnalysisPanel.tsx` (async getAllBuildingsForBounds, async module runners)

---

## Task 6: System Profile Editing + Extended Parameters
**Status**: COMPLETE

### Problem
No edit UI for systems; limited parameters.

### Fix
- 8 new optional parameters on SystemProfile: mechanical_tilt_deg, electrical_tilt_deg, vertical_beamwidth_deg, cable_loss_db, bandwidth_mhz, mimo_config, qrxlevmin_dbm, diversity_gain_db
- New `SystemForm` component (replaces AddSystemForm) supporting add + edit modes
- Collapsible "Advanced Settings" section for optional parameters
- Edit button (pencil icon) on each system row in SystemPanel
- Azimuth auto-calculation from deployment→target bearing with "Use auto" button

### Files Created
- `src/components/panels/SystemForm.tsx`

### Files Modified
- `src/models/types.ts` (8 optional fields on SystemProfile)
- `src/components/panels/SystemPanel.tsx` (edit button, editingSystemId state)
- `src/components/panels/AddSystemForm.tsx` (re-exports SystemForm for backward compat)

---

## Task 7: Manual Coordinate Editing + Format Switching
**Status**: COMPLETE

### Problem
Coordinates only editable by map click/drag. No text input or coordinate system support.

### Fix
- New `coordinateConverter.ts` utility: DD ↔ DMS ↔ UTM ↔ MGRS conversions
- New `CoordinateEditor` component: format dropdown + text input + Apply button
- Integrated inline in AnalysisPanel below Target and Deploy status rows
- Pencil (✎) icon toggles coordinate editor
- Format switching converts in-place without data loss
- Uses proj4 (UTM) and mgrs (MGRS) libraries

### Dependencies Added
- `proj4` + `@types/proj4` — UTM coordinate conversions
- `mgrs` — Military Grid Reference System conversions

### Files Created
- `src/utils/coordinateConverter.ts`
- `src/components/panels/CoordinateEditor.tsx`

### Files Modified
- `src/components/panels/AnalysisPanel.tsx` (CoordinateEditor integration)

---

## Session 6 — New Tests (71 tests in 4 new files)
- `src/__tests__/utils/coordinateConverter.test.ts` (30 tests)
- `src/__tests__/services/buildingDbService.test.ts` (12 tests)
- `src/__tests__/services/israelBuildingImporter.test.ts` (7 tests)
- `src/__tests__/modules/prediction/comparison/comparisonConfig.test.ts` (22 tests)

## Session 6 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 294 tests pass (223 existing + 71 new)
- [x] `npm run build` — production build succeeds (939 KB)

---

# Session 7 — Fix: Persistent Buildings Not Affecting Analysis

---

## Bug Fix 13: Tile Key Mismatch — DB Buildings Ignored in Analysis
**Status**: COMPLETE

### Problem
After importing 1.3M buildings via the Israel import, Module 2 (Reverse Analysis) heatmap showed perfect concentric circles with **no building effects** — as if no buildings existed. The persistent building database was loaded but never used in calculations.

### Root Cause: Tile Key Grid Misalignment
The Israel building importer and the spatial query service used **two different tile grids** offset by 0.05 degrees:

- **Import** (`israelBuildingImporter.ts`): Started at `ISRAEL_BOUNDS.south = 29.45`, generating tile keys: `"29.45_34.20"`, `"29.55_34.20"`, ..., `"32.05_34.70"`, ...
- **Query** (`buildingDbService.ts`): Used `Math.floor(value / 0.1) * 0.1` alignment, generating keys: `"29.40_34.20"`, `"29.50_34.20"`, ..., `"32.00_34.70"`, ...

The keys **never matched** — e.g., query requested `"32.00_34.70"` but the stored tile was `"32.05_34.70"`. `getBuildingsInBounds()` returned 0 buildings, so all modules received `undefined` for buildings.

### Secondary Bug: IEEE 754 Floating-Point Division
`alignToTileGrid()` used `Math.floor(value / 0.1) * 0.1` — but `0.1` is not exactly representable in IEEE 754 binary64. For example, `29.4 / 0.1 = 293.9999...` → `Math.floor` = 293 → result 29.3 instead of 29.4. Even correctly-aligned values produced wrong tile keys.

### Fix (4 parts)

**1. Aligned Israel bounds** — `israelBuildingImporter.ts`:
- Changed `ISRAEL_BOUNDS` from `south: 29.45, north: 33.35` to `south: 29.40, north: 33.40` (0.1°-aligned boundaries)
- Rewrote `generateIsraelTileKeys()` to call `getTileKeysForBounds(ISRAEL_BOUNDS)` instead of its own independent loop — ensures identical key generation

**2. Fixed floating-point arithmetic** — `buildingDbService.ts`:
- Changed `alignToTileGrid()` from `Math.floor(value / 0.1) * 0.1` to `Math.floor(value * 10) / 10` — multiplying by 10 (exact integer) avoids the imprecise division by 0.1
- Used `Math.round((lat + 0.1) * 10) / 10` in the for-loop to prevent error accumulation

**3. Automatic tile migration** — `buildingDbService.ts`:
- New `migrateUnalignedTiles()` function re-keys existing tiles with non-aligned keys to the correct aligned grid
- Processes one tile at a time (memory-safe — never loads all 1.3M buildings at once)
- For each building, computes centroid → aligned tile key → merges into correct tile
- Deduplicates by building ID when merging
- Auto-triggered on first `getBuildingsInBounds()` call (one-time, then cached flag)

**4. Storage API extension** — `storageService.ts`:
- Added `remove(tileKey)` and `getAllKeys()` to `buildingTileStorage` for migration support

### Files Modified
- `src/services/buildingDbService.ts` — new `alignToTileGrid()`, FP-safe `getTileKeysForBounds()`, `migrateUnalignedTiles()`, auto-migrate wrapper
- `src/services/israelBuildingImporter.ts` — aligned bounds, uses `getTileKeysForBounds()`
- `src/services/storageService.ts` — `remove` + `getAllKeys` on buildingTileStorage
- `src/__tests__/services/buildingDbService.test.ts` — 18 tests (was 12): alignToTileGrid, FP stability, import-query key alignment
- `src/__tests__/services/israelBuildingImporter.test.ts` — 9 tests (was 7): aligned bounds, key alignment, import-query key match

---

## Session 7 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 302 tests pass (294 existing, 8 new/updated)
- [x] `npm run build` — production build succeeds (940 KB)

---

## Improvement 21: Building Loss Performance Optimization (Bbox Pre-Filter + Async Sweep)
**Status**: COMPLETE
**Session**: 7b

### Problem
With 9,342 buildings loaded from the persistent IndexedDB, Module 2 (Reverse Analysis) caused the browser to become unresponsive ("Page Unresponsive" dialog). The computation ran 14.9 million ray-polygon intersection tests synchronously on the main thread (1,600 grid points x 9,342 buildings = 14.9M `turf.lineIntersect()` calls), blocking the UI for 30-75 seconds.

### Solution

**Part A: Bounding-Box Spatial Pre-Filter (~100x fewer intersection tests)**
- For each ray (tx→rx), compute its axis-aligned bounding box
- Only test buildings whose bbox overlaps the ray's bbox
- Most buildings (95%+) are far from any given ray and get skipped via pure arithmetic
- Before: 9,342 `turf.lineIntersect()` calls per grid point
- After: ~10-50 `turf.lineIntersect()` calls per grid point
- Total: 14.9M → ~50K-150K tests → ~1-2 seconds

**Part B: Async Chunked Execution (responsive UI)**
- New `reversePositioningSweepAsync()` function processes grid points in batches of 100
- Yields between batches with `setTimeout(resolve, 0)` so the browser stays responsive
- `onProgress` callback reports percentage for progress bar display

**Part C: Progress Bar UI**
- Replaced "Computing..." text with an animated progress bar showing percentage
- Progress mapping: 0-5% grid generation, 5-10% building fetch, 10-100% computation

### Implementation Details

**1. Bbox pre-filter** — `buildingLoss.ts`:
- New types/helpers: `BuildingBBox`, `computeBuildingBBox()`, `bboxOverlap()`
- New export: `precomputeBuildingBBoxes(buildings)` → `Map<string, BuildingBBox>`
- `calculateBuildingLoss()` accepts optional `buildingBBoxes` parameter
- Before each `turf.lineIntersect()`, checks bbox overlap — skips if no overlap
- Ray bbox padded by 0.0002° (~22m) to account for building widths near ray edge
- Backward compatible (parameter is optional)

**2. Bbox threading** — all module functions:
- `reversePositioning.ts`: Pre-computes bboxes once in `reversePositioningSweep()`, passes down
- `servingCellFinder.ts`: `findServingCell()` accepts optional `buildingBBoxes`, passes to `calculateBuildingLoss()`
- `bestServerMap.ts`: Pre-computes bboxes once in `generateBestServerMap()`, passes to `findServingCell()`
- `comparisonEngine.ts`: Pre-computes bboxes once in `runComparisonFromModule1()`, passes through

**3. Async chunked sweep** — `reversePositioning.ts`:
- New `reversePositioningSweepAsync()` with chunked execution
- Shared `processReverseGridPoint()` helper ensures sync and async produce identical results
- Original sync function unchanged (existing tests use it)

**4. Progress bar** — `AnalysisPanel.tsx`:
- Module 2 uses `reversePositioningSweepAsync()` with progress callback
- Progress bar shows percentage with animated fill transition
- All three modules benefit from bbox pre-computation

### Files Modified
- `src/modules/propagation/buildingLoss.ts` — bbox pre-filter + `precomputeBuildingBBoxes()` (added in prior step)
- `src/modules/prediction/reverse/reversePositioning.ts` — async chunked sweep + bbox threading
- `src/modules/prediction/serving-cell/servingCellFinder.ts` — accept optional bboxes
- `src/modules/prediction/serving-cell/bestServerMap.ts` — pre-compute + pass bboxes
- `src/modules/prediction/comparison/comparisonEngine.ts` — pre-compute + pass bboxes
- `src/components/panels/AnalysisPanel.tsx` — async sweep + progress bar UI

### Tests Added
- `src/__tests__/modules/propagation/buildingLoss.test.ts` — 9 new tests: bbox helpers, pre-filter effectiveness, result equivalence with/without bboxes
- `src/__tests__/modules/prediction/reverse/reversePositioning.test.ts` — 3 new tests: async sweep equivalence, progress callback, empty grid

---

## Session 7b — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 314 tests pass (302 existing, 12 new)
- [x] `npm run build` — production build succeeds (941 KB)

---

## Improvement 22: Fix Buildings Not Loading from IndexedDB + Dev Server Port Stability
**Status**: COMPLETE
**Session**: 8

### Problem
After Session 7b's performance optimization, Module 1 and Module 2 no longer took buildings from the persistent IndexedDB into account. Analysis results showed clean concentric circles with no building shadowing. The AnalysisPanel displayed "Buildings: None (auto-loaded from DB if available)" even after running modules.

### Root Cause
The Vite dev server silently switched from port 5173 to port 5176 when 5173 was occupied by other processes. IndexedDB is scoped per-origin (protocol + hostname + port), so `http://localhost:5176` has a fresh, empty database — the 9,342 Israel buildings imported in previous sessions are stored in `http://localhost:5173`'s IndexedDB. The analysis code was correct; the buildings weren't accessible at the new origin.

A secondary issue was a display bug: when no buildings were found, `dbBuildingCount` stayed as `null` (never set), so the status showed a misleading "None (auto-loaded from DB if available)" instead of clearly indicating "0 from DB".

### Fixes Applied

**1. Pin dev server port** — `vite.config.ts`:
- Added `server.port: 5173`, `server.strictPort: true`, `server.host: true`
- Vite now **fails loudly** if port 5173 is occupied instead of silently switching ports
- This protects IndexedDB data from being stranded at an unreachable origin

**2. Proactive DB building count check** — `AnalysisPanel.tsx`:
- Added `useEffect` on mount that calls `getCachedTileCount()` from `buildingDbService.ts`
- If tiles exist, status shows "DB tiles found (run analysis to count)"
- If no tiles, status shows "None (import via Buildings tab)"
- User gets immediate feedback about DB status before running any module

**3. Fixed `dbBuildingCount` display bug** — `AnalysisPanel.tsx`:
- Moved `setDbBuildingCount(dbBuildings.length)` before the early return
- Now always updates the count (even when 0), so the status is always accurate

**4. Added error logging** — `AnalysisPanel.tsx`:
- Changed silent `catch {}` to `catch (err) { console.warn(...) }`
- DB failures are now visible in the browser console for debugging

### Files Modified
- `vite.config.ts` — Pin port 5173 + strictPort
- `src/components/panels/AnalysisPanel.tsx` — Proactive DB check, display bug fix, error logging

---

## Improvement 23: Show System Name in Module 2 Results (cosmetic)
**Status**: COMPLETE
**Session**: 8b

### Problem
When viewing Module 2 (Reverse) results and clicking a grid point, the "Serving Cell" field showed "N/A". This was confusing because Module 2 evaluates a specific system's coverage — there is no serving cell concept.

### Fix
In `ResultsPanel.tsx`, the `PointDetail` component now receives the `moduleType` and `systemName`. For Module 2 results:
- The label changes from "Serving Cell" to "System"
- The value shows the system name (e.g. "Portable Unit") instead of "N/A"

Module 1 and Module 3 results are unchanged.

### Files Modified
- `src/components/panels/ResultsPanel.tsx` — Import `useSystemStore`, pass moduleType + systemName to `PointDetail`, conditionally display system name for Module 2

---

## Session 8b — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 314 tests pass
- [x] `npm run build` — production build succeeds (941 KB)

---

# Session 9 — Terrain Diffraction Support

---

## Improvement 24: Terrain-Aware RF Propagation (ITU-R P.526 Knife-Edge Diffraction)
**Status**: COMPLETE

### Problem
CellPredict had no terrain awareness — hills, ridges, and valleys between TX and RX were ignored. Predictions in hilly regions (Galilee, Judean hills) were inaccurate because propagation models assumed flat terrain.

### Solution
Full terrain diffraction pipeline using Mapzen Terrain Tiles (AWS S3, free, ~4m resolution at zoom 15). On-demand tile fetch, IndexedDB caching, ITU-R P.526 single knife-edge diffraction loss calculation along each TX-RX path. Terrain loss (`terrain_loss_db`) added to RSS formula alongside building loss.

### Key Technical Details
- **Data source**: Mapzen Terrain Tiles on AWS S3 (Terrarium PNG encoding)
- **Resolution**: ~4.1m/pixel at zoom 15 (31N latitude, Israel)
- **Tile decode**: `elevation = (R x 256 + G + B / 256) - 32768` via OffscreenCanvas
- **Lookup**: O(1) per point via tile-key hash map + bilinear interpolation
- **Diffraction model**: ITU-R P.526 knife-edge: `J(v) = 6.9 + 20*log10(sqrt((v-0.1)^2+1) + v - 0.1)`
- **Practical threshold**: Only apply loss when dominant Fresnel v > -0.1
- **Loss cap**: 35 dB maximum per path
- **Endpoint filter**: Skip profile points within 100m of TX/RX (unreliable Fresnel zone at endpoints)
- **Expanded bounds**: Terrain tiles fetched for full TX-RX path coverage (polygon + cells + target + deployment)

### Files Created (5)
- `src/services/terrainTileService.ts` — Mapzen AWS tile fetch + Terrarium PNG decode
- `src/services/elevationDbService.ts` — O(1) elevation lookup + IndexedDB caching
- `src/modules/propagation/terrainLoss.ts` — ITU-R P.526 knife-edge diffraction
- `src/stores/terrainStore.ts` — Zustand store (terrainEnabled, showTerrainOverlay, cachedTileCount)
- `src/components/panels/TerrainPanel.tsx` — Terrain settings UI (enable/disable, cache status, info)

### Files Modified (10)
- `src/models/types.ts` — ElevationPoint, TerrainLossResult interfaces
- `src/services/storageService.ts` — DB v3, TerrainTile type, terrain_tiles store
- `src/modules/propagation/rssCalculator.ts` — terrain_loss_db parameter in RSS formula
- `src/modules/prediction/serving-cell/servingCellFinder.ts` — elevationLookup threading
- `src/modules/prediction/serving-cell/bestServerMap.ts` — elevationLookup threading
- `src/modules/prediction/reverse/reversePositioning.ts` — elevationLookup threading (4 functions)
- `src/modules/prediction/comparison/comparisonEngine.ts` — elevationLookup threading (3 functions)
- `src/stores/uiSettingsStore.ts` — 'terrain' added to sidePanelTab union
- `src/components/panels/SidePanel.tsx` — Terrain tab added
- `src/components/panels/AnalysisPanel.tsx` — Terrain orchestration with expanded bounds per module

### Tests Created
- `src/__tests__/modules/propagation/terrainLoss.test.ts` — 28 tests (knife-edge loss, Fresnel nu, elevation profile, terrain loss calculation, flat terrain, ridge scenarios, null lookups)

---

## Session 9 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 342 tests pass (314 existing + 28 new)
- [x] `npm run build` — production build succeeds (952 KB)

---

# Session 10 — Side Panel Fix + Terrain Visual Overlay

---

## Improvement 25a: Side Panel Width Fix
**Status**: COMPLETE

### Problem
With 7 tabs (Cells, Systems, Analysis, Results, Scenarios, Buildings, Terrain), the side panel at `w-80` (320px) was too narrow — tab labels were cramped/truncated.

### Fix
Changed `w-80` (320px) to `w-96` (384px) in SidePanel.tsx. Each tab now gets ~49px instead of ~41px.

### Files Modified
- `src/components/panels/SidePanel.tsx` — `w-80` to `w-96`

---

## Improvement 25b: Topographic Map Overlay
**Status**: COMPLETE

### Problem
No way to visually see terrain elevation on the map. Terrain calculations were working (Session 9) but the user had no visual reference for topography.

### Fix
Added OpenTopoMap semi-transparent overlay (50% opacity) on top of the existing OSM base map. Shows contour lines, hillshading, and elevation markings. Toggleable via checkbox in the Terrain panel. Uses the existing `showTerrainOverlay` flag from `terrainStore.ts`.

### Files Created (1)
- `src/components/map/TerrainOverlayLayer.tsx` — OpenTopoMap TileLayer wrapper, reads `showTerrainOverlay` from terrain store

### Files Modified (2)
- `src/components/map/MapContainer.tsx` — Added `<TerrainOverlayLayer />` after base OSM layer
- `src/components/panels/TerrainPanel.tsx` — Added "Show topographic overlay on map" checkbox

---

## Session 10 — Final QA
- [x] `npm run typecheck` — zero errors
- [x] `npm run test` — 342 tests pass
- [x] `npm run build` — production build succeeds (953 KB)
