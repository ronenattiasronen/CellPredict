# CellPredict — Improvements Tracker

## Overview
Nine improvements implemented across two sessions. All 202 tests pass, typecheck clean, build succeeds.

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

## Session 2 — Files Modified (13)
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
