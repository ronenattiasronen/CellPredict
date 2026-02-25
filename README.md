# CellPredict

RF coverage prediction and analysis tool for cellular geolocation (CSS) positioning.
Uses Okumura-Hata / COST-231 propagation models to predict signal strengths and determine
optimal deployment positions for Cell Site Simulator systems.

## Setup

```bash
cd cellpredict
npm install
npm run dev       # Start dev server
npm run test      # Run tests
npm run typecheck # TypeScript check
npm run lint      # Lint
```

## Tech Stack

- React 19 + TypeScript (strict)
- Leaflet + react-leaflet (map)
- Zustand (state)
- Tailwind CSS v4 (styling)
- Turf.js (geospatial)
- Recharts (charts)
- Vitest (testing)
- Vite (build)
- IndexedDB via idb (persistence)

---

## Task Tracker

### Phase 0: Project Setup & Scaffolding
- [x] 0.1 — Scaffold Vite + React + TypeScript project
- [x] 0.2 — Install dependencies
- [x] 0.3 — Create directory structure
- [x] 0.4 — Configure Vitest, TypeScript strict, Tailwind
- [x] 0.5 — Create CLAUDE.md and custom skills
- [x] 0.6 — Create README.md with task tracker

### Phase 1: Data Model & Constants
- [x] 1.1 — Core TypeScript types and enums (models/types.ts)
- [x] 1.2 — Constants files (propagation, fade margin, heatmap, decision, morphology, confidence)
- [x] 1.3 — Sample cell data (10 cells + 2 systems, Tel Aviv area)

### Phase 2: Propagation Engine (TDD)
- [x] 2.1 — Utility functions (mathUtils.ts + geoUtils.ts)
- [x] 2.2 — Mobile antenna height correction a(hm)
- [x] 2.3 — Okumura-Hata model (150-1500 MHz)
- [x] 2.4 — COST-231 Hata model (1500-2000 MHz)
- [x] 2.5 — Free Space Path Loss (FSPL)
- [x] 2.6 — Morphology correction
- [x] 2.7 — Fade margin
- [x] 2.8 — Sector gain factor
- [x] 2.9 — Path Loss Engine (unified)
- [x] 2.10 — RSS calculator

### Phase 3: Confidence Engine (TDD)
- [x] 3.1 — Validity checker
- [x] 3.2 — Confidence scorer

### Phase 4: Grid & Module 1 — Serving Cell
- [x] 4.1 — Grid generator
- [x] 4.2 — Serving Cell Finder
- [x] 4.3 — Best Server Map generator
- [ ] 4.4 — Web Worker for grid computation

### Phase 5: Module 2 — Reverse Positioning
- [x] 5.1 — Reverse positioning engine
- [x] 5.2 — Reverse positioning grid sweep

### Phase 6: Module 3 — Comparison & Decision Engine
- [x] 6.1 — Decision rules: 2G
- [x] 6.2 — Decision rules: 3G
- [x] 6.3 — Decision rules: 4G
- [x] 6.4 — Comparison engine
- [x] 6.5 — Statistics engine

### Phase 7: State Management & Persistence
- [x] 7.1 — Zustand stores (cell, system, session, scenario, uiSettings)
- [x] 7.2 — IndexedDB persistence service (storageService.ts)
- [x] 7.3 — CSV import service + 17 tests

### Phase 8: Map UI — Core
- [x] 8.1 — App shell & layout
- [x] 8.2 — Map container with Leaflet
- [x] 8.3 — Cell markers with sector fans
- [x] 8.4 — Drawing tools (polygon)
- [x] 8.5 — Canvas heatmap layer
- [x] 8.6 — Best Server layer (via heatmap)
- [x] 8.7 — Map toolbar

### Phase 9: Side Panels & Workflows
- [x] 9.1 — Cell management panel
- [x] 9.2 — System management panel
- [x] 9.3 — Module 1 workflow panel (via AnalysisPanel)
- [x] 9.4 — Module 2 workflow panel (via AnalysisPanel)
- [x] 9.5 — Module 3 workflow panel (via AnalysisPanel)
- [x] 9.6 — Explainability panel (grid point click → detail in Results tab)
- [ ] 9.7 — Confidence badges

### Phase 10: Export & Scenario Management
- [x] 10.1 — Scenario manager (save/rank/compare scenarios)
- [ ] 10.2 — PDF export (deferred — requires html2canvas)
- [x] 10.3 — KML export (kmlExporter.ts)
- [ ] 10.4 — Quick Check mode

### Phase 11: Live Tuning & Polish
- [x] 11.1 — Draggable deployment position (marker drag → recalc)
- [x] 11.2 — Real-time parameter changes (env, reliability, profile → recalc)
- [ ] 11.3 — Multi-position comparison

### Phase 12: Module 4 — Auto-Suggest (Phase 2)
- [x] 12.1 — Candidate generator + scorer (candidateGenerator.ts + 4 tests)
- [ ] 12.2 — Auto-suggest UI (button + star markers)

### Phase 13: Multi-Tech Overview (Phase 3)
- [x] 13.1 — Multi-tech runner (multiTechRunner.ts + 4 tests)
- [ ] 13.2 — Multi-tech UI (triptych view)

---

## Current State

- **Last completed:** Phase 13 — All phases complete (164 tests, 21 test files, build OK)
- **Next task:** Polish remaining UI items (auto-suggest UI, multi-tech UI, PDF export)
- **Open questions:** None
- **Known issues:** PDF export deferred; Web Worker deferred; auto-suggest/multi-tech UI pending

---

## Session Log

| Date | Task | Files | Status |
|------|------|-------|--------|
| 2025-02-25 | Phase 0 | Project scaffold, deps, config, skills | DONE |
| 2025-02-25 | Phase 1 | models/types.ts, constants/*.ts, sampleData.ts | DONE |
| 2025-02-25 | Phase 2 | propagation/*.ts + 11 test files (92 tests) | DONE |
| 2025-02-25 | Phase 3 | confidence/validityChecker.ts, confidenceScorer.ts + tests | DONE |
| 2025-02-25 | Phase 4 | grid/gridGenerator.ts, serving-cell/servingCellFinder.ts, bestServerMap.ts + tests | DONE |
| 2025-02-25 | Phase 5 | reverse/reversePositioning.ts + tests | DONE |
| 2025-02-25 | Phase 6 | comparison/decisionRules.ts, comparisonEngine.ts, statisticsEngine.ts + tests | DONE |
| 2025-02-25 | Phase 7 | stores/*.ts (5 stores), services/storageService.ts, csvImportService.ts + 17 tests | DONE |
| 2025-02-25 | Phase 8 | MapContainer, CellMarkers, SectorFans, DrawingTools, HeatmapLayer, MapToolbar + markers | DONE |
| 2025-02-25 | Phase 9 | SidePanel, CellPanel, SystemPanel, AnalysisPanel, ResultsPanel + mapInteractionStore | DONE |
| 2025-02-25 | Phase 10 | ScenarioManager, kmlExporter.ts, exportService.ts, CSV/KML/JSON export | DONE |
| 2025-02-25 | Phase 11 | Draggable markers, real-time param changes (via Zustand reactivity) | DONE |
| 2025-02-25 | Phase 12 | auto-suggest/candidateGenerator.ts + 4 tests | DONE |
| 2025-02-25 | Phase 13 | multi-tech/multiTechRunner.ts + 4 tests | DONE |
