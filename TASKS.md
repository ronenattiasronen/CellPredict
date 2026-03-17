# CellPredict — Task Tracker

## Sprint 5: Fix Out-of-Memory Crash During Analysis (March 2026)

### Task 1: Async Chunked Processing (PRIMARY FIX)
- [x] Step 1: Add `generateBestServerMapAsync()` to `bestServerMap.ts` + TDD tests (6 tests)
- [x] Step 2: Add `runComparisonFromModule1Async()` to `comparisonEngine.ts` + TDD tests (4 tests)

### Task 2: Store Refactor — Eliminate Memory Duplication
- [x] Step 1: Create `selectHeatmapResults` + `selectAnalysisStats` derived selectors
- [x] Step 2: Update consumer components (ResultsPanel, MapClickHandler, HeatmapLayer)

### Task 3: Wire Async Functions in UI
- [x] Step 1: Update `AnalysisPanel.tsx` Module 1 → `generateBestServerMapAsync()` + progress (25-95%)
- [x] Step 2: Update `AnalysisPanel.tsx` Module 3 → `runComparisonFromModule1Async()` + progress (25-80%)

### Task 4: Grid Safety Cap (Secondary Guardrail)
- [x] Step 1: Add `MAX_GRID_POINTS` + `GridTooLargeError` + pre-check estimation (3 tests)

### Task 5: Fix Remaining OOM — Terrain + Neighbors + Streaming
- [x] Step 1: Cap neighboring cells to top 10 in `servingCellFinder.ts` + TDD tests (2 tests)
- [x] Step 2: Filter cells to nearby ones in `AnalysisPanel.tsx` (fixes 15% crash)
- [x] Step 3: Stream terrain tiles via `buildStreamingElevationLookup()` in `elevationDbService.ts` + TDD tests (8 tests)
- [x] Step 4: Wire streaming + progress into AnalysisPanel (Module 1, 2, 3)
- [x] Step 5: Run full test suite + typecheck — 373 tests passing (35 files), typecheck clean

### Final Validation
- [x] Run full test suite — 373 tests passing (35 files)
- [x] Typecheck clean
- [x] Dev server running at http://localhost:5173

---

## Sprint 4: Multi-Region Sample Data (March 2026)

### Task 1: Multi-Region Procedural Generator
- [x] Step 1: Add RegionConfig interface + 3 region definitions (TLV, Gaza, West Bank)
- [x] Step 2: Add GAZA_AREA_NAMES and WB_AREA_NAMES (~20 real landmarks each)
- [x] Step 3: Refactor generateSampleCells() with round-robin region assignment
- [x] Step 4: Update cell ID format to include region prefix (TLV-G4-015, GAZA-G2-003, WB-G3-012)

### Task 2: Update Tests
- [x] Step 1: Update coordinate bounds test to check all 3 regions
- [x] Step 2: Add "distributes cells across 3 regions" test
- [x] Step 3: Add "cell IDs include region prefix" test
- [x] Step 4: Verify all 350 tests pass (33 files)

### Task 3: Auto-Fit Map on Sample Load
- [x] Step 1: Add pendingFitBounds to mapInteractionStore
- [x] Step 2: Add FitBoundsWatcher component in MapContainer
- [x] Step 3: Trigger fitBounds in CellPanel after loading sample data
- [x] Step 4: Update tooltip text to mention all 3 regions

### Final
- [x] Run full test suite — 350 tests passing (33 files)
- [x] Typecheck clean
- [x] Production build succeeds (1,019 KB)
- [x] Dev server running at http://localhost:5173
- [x] All tasks complete

---

## Sprint 3: Persistence Fix v3 + Coordinate Format (March 2026)

### Task 1: Fix Project Persistence (BUG — Data Loss, 3rd Attempt) — CRITICAL
**Root cause: React StrictMode double-mount saves empty stores to IndexedDB**
- [x] Step 1: Add `dataLoadedRef` guard to unmount save cleanup
- [x] Step 2: Add debounced save-on-mutation (Zustand subscribe to all 4 stores)
- [x] Step 3: Reset refs on mount + guard all save paths with `dataLoadedRef`
- [x] Step 4: Verify typecheck + tests pass (348/348)
- [x] Step 5: Build succeeds

### Task 2: Cell Details Coordinate Format
- [x] Step 1: Import `formatCoordinate` + `useUISettingsStore` in CellPanel
- [x] Step 2: Replace `.toFixed(6)` with `formatCoordinate()` in CellDetails
- [x] Step 3: Verify typecheck + tests + build pass (348/348, build clean)

### Final
- [x] Run full test suite — 348 tests passing
- [x] Verify build succeeds
- [x] All tasks complete

---

## Completed Sprints

### Sprint 2 (completed)
- [x] Fix IndexedDB transaction pattern (synchronous queuing)
- [x] Add error handling + beforeunload listener
- [x] Expandable cell cards with inline edit
- [x] Dual-purpose AddCellForm (add + edit)
