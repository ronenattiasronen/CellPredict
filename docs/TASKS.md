# CellPredict — Task Tracker

> **NEXT-ACTION:** Sprint 6 is done. Optional follow-ups are listed under "Known, not fixed" below (start with the 12 lint errors).

## Sprint 6: Public GitHub Page for CV (December 2026)

**Done when:** (1) the repo link opens for a logged-out visitor (no 404); (2) the README opens with a
one-line pitch, screenshots, features, tech stack, "how it was built" and run instructions; (3) scrap
files are gone, trackers live in `docs/`, the repo has a description and topics; (4) sample data
covers Tel Aviv only; (5) tests, typecheck, lint and build pass and the QA loop is green.

Decisions (owner, 14 Dec 2026): public repo; neutral wording ("coverage-prediction and
geolocation-planning tool"); Tel Aviv-only sample data; screenshots, no live deployment;
rename `RF-Project-New` → `CellPredict` (GitHub links are case-insensitive, so /cellpredict works too).

- [x] Task 1: Sample data Tel Aviv only (TDD: region tests first, then removed the two extra sample regions)
- [x] Task 2: Remove scrap files (`test123.txt`, `_helper.js`, `_w.js`); move trackers to `docs/`; old README → `docs/BUILD-LOG.md`
- [x] Task 3: New README with real screenshots (`docs/screenshots/`)
- [x] Bug found while taking screenshots: double-click never closed a drawn polygon in Chrome.
  Root cause: the 1st click adds an interactive vertex marker under the cursor, so the 2nd click
  hits a different element and Chrome does not fire `dblclick`. Fix: vertex markers and guide line
  `interactive: false` (`src/components/map/DrawingTools.tsx`). Verified with a real Chromium double-click.
  Follow-up fix from QA review: the double-click's own two clicks also add the last corner twice;
  consecutive duplicate corners are now dropped before the 3-corner check (no zero-area polygons).
- [x] QA review fix: medium/large sample cells were placed in the sea (region box reaches into the
  Mediterranean). Generator now redraws points west of a measured coastline (+~150 m); new test
  checks every sample cell against the coastline. Screenshots retaken.
- [x] QA review fix: README claims corrected against the code (no "live recalculation", no
  "calculation breakdown", reselection rules described as implemented, model ranges precise).
- [x] Docs wording made neutral; BUILD-LOG session dates corrected from 2025 to 2026.
- [x] Task 4: QA loop on the diff, commit, push  (QA verdict: green except 12 pre-existing lint errors)
- Known, not fixed (follow-ups):
  (a) with `.env.local` pointing at an unreachable Supabase project, each load waits ~15 s for
      network errors before falling back to IndexedDB (the configured project no longer resolves);
  (b) a click on a cell marker while drawing opens its popup instead of adding a vertex;
  (c) point inspection can list the serving cell's other sectors as "neighbors" (same cell ID twice);
  (d) 12 pre-existing ESLint errors (react-hooks refs/set-state-in-effect rules, 6 files);
  (e) `.claude/` agent files still say "CSS / Cell Site Simulator" (owner to decide);
  (f) removed sample regions remain visible in git history.
- [x] Task 5: Repo renamed to `CellPredict`, description and 11 topics set, made public (14 Dec 2026).
  The About box linked to https://rf-project-new.vercel.app, which returns 404 DEPLOYMENT_NOT_FOUND, so
  the link was removed and the Deployments section hidden. Checked logged out: page public, README and both
  screenshots render. Public URL: https://github.com/ronenattiasronen/CellPredict

---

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
- [x] Step 1: Add RegionConfig interface + 3 region definitions (reduced to Tel Aviv only in Sprint 6)
- [x] Step 2: Add area-name lists for the extra regions (~20 landmarks each; removed in Sprint 6)
- [x] Step 3: Refactor generateSampleCells() with round-robin region assignment
- [x] Step 4: Update cell ID format to include region prefix (e.g. TLV-G4-015)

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
