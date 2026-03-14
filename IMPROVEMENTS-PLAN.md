# CellPredict — 8 Improvements Task Tracker

## Status Legend
- [x] Not started
- [~] In progress
- [x] Completed

---

## Phase 1: Foundation

### 1A — Global Coordinate Format (Improvement 6)
- [x] Add `coordinateFormat` to `uiSettingsStore.ts`
- [x] Update `CoordinateEditor.tsx` to use global format
- [x] Update `TargetMarkers.tsx` coordinate display
- [x] Update `DeploymentMarker.tsx` coordinate display
- [x] Update `AnalysisPanel.tsx` coordinate display
- [x] Update `CellPanel.tsx` coordinate display
- [x] Add format selector to `MapToolbar.tsx`

### 1B — Dual Cell Height (Improvement 4)
- [x] Add `elevation_m` to `Cell` type
- [x] Create `effectiveHeight.ts` utility + tests
- [x] Update `AddCellForm.tsx` with elevation field
- [x] Update `csvImportService.ts` for elevation column
- [x] Update `exportService.ts` for elevation column
- [x] Integrate into `bestServerMap.ts`
- [x] Integrate into `reversePositioning.ts`
- [x] Integrate into `comparisonEngine.ts`

## Phase 2: Multiple Entities

### 2A — Multiple Polygons (Improvement 1)
- [x] Add `NamedPolygon` type + `polygonId`/`clipToPolygon` to `AnalysisLayer`
- [x] Add multi-polygon state to `mapInteractionStore.ts`
- [x] Update `DrawingTools.tsx` for multi-polygon
- [x] Update `AnalysisPanel.tsx` with polygon selector
- [x] Update `HeatmapLayers.tsx` for per-layer polygon lookup
- [x] Update `MapToolbar.tsx` clear button

### 2B — Multiple Deployment Points (Improvement 2)
- [x] Add `DeploymentPoint` type + `visible` to `TargetPoint`
- [x] Add multi-deployment state to `mapInteractionStore.ts`
- [x] Create `DeploymentMarkers.tsx` (rename from singular)
- [x] Update `MapClickHandler.tsx`
- [x] Update `MapContainer.tsx` imports
- [x] Update `TargetMarkers.tsx` for visibility filter
- [x] Update `AnalysisPanel.tsx` with deployment selector

## Phase 3: Analysis & Popup Enhancements

### 3A — Module 2 Heatmap Area Option (Improvement 3)
- [x] Add heatmap area toggle to `AnalysisPanel.tsx`
- [x] Update `runModule2` logic for polygon-constrained mode
- [x] Update `HeatmapLayers.tsx` for conditional Module 2 clipping

### 3B — Edit Coordinates from Popup (Improvement 5)
- [x] Add `CoordinateEditor` to target marker popup
- [x] Add `CoordinateEditor` to deployment marker popup

## Phase 4: Toolbar Points Panel (Improvement 7)
- [x] Add "Points" dropdown to `MapToolbar.tsx`
- [x] Targets section with show/hide toggles
- [x] Deployments section with show/hide toggles

## Phase 5: Dashboard & Projects (Improvement 8)
- [x] Install react-router-dom
- [x] Add `Project` type
- [x] Create `projectStorageService.ts`
- [x] Update `storageService.ts` (v4 + migration)
- [x] Create `projectStore.ts`
- [x] Create `Dashboard.tsx`
- [x] Create `ProjectWorkspace.tsx`
- [x] Restructure `App.tsx` with routing
- [x] Update `main.tsx` with BrowserRouter
- [x] Tests for project store + storage

## Final Verification
- [x] All existing tests pass
- [x] New tests pass
- [x] TypeScript clean
- [x] Build clean
- [x] Manual smoke test
