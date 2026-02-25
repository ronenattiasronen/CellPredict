---
name: cellpredict-architecture
description: >
  CellPredict project structure, module dependencies, component hierarchy,
  and key architectural decisions. Use when creating new files, deciding where
  code should go, understanding module dependencies, or structuring new features.
---

# CellPredict Architecture — Reference

## Tech Stack
- **Frontend:** React 19 with TypeScript (strict mode)
- **Map:** Leaflet with react-leaflet
- **State:** Zustand
- **Styling:** Tailwind CSS v4
- **Computation:** Turf.js (geo), Web Workers (heavy grid calculations)
- **Charts:** Recharts (histogram, statistics)
- **Export:** jsPDF (reports), xlsx (spreadsheets), tokml (KML/KMZ)
- **Persistence:** IndexedDB via idb wrapper
- **Testing:** Vitest + React Testing Library
- **Build:** Vite

## Project Structure
```
/src
  /components
    /map           — MapContainer, DrawingTools, HeatmapLayer, CellMarkers,
                     SectorFans, BestServerLayer, ConfidenceBadges, MapToolbar
    /panels        — SidePanel, CellDetails, SystemSelector, ResultsPanel,
                     StatisticsPanel, ConfidencePanel, ScenarioManager,
                     ExplainabilityPanel
    /toolbar       — ColorProfileToggle, ReliabilitySelector,
                     LayerToggles, EnvironmentSelector
    /modals        — ImportDataModal, ExportReportModal, QuickCheckModal,
                     ScenarioCompareModal
    /charts        — Histogram, AreaBreakdownChart
    /ui            — shadcn/ui components (Button, Card, Dialog, etc.)
  /modules
    /propagation   — okumuraHata.ts, cost231.ts, fspl.ts, pathLossEngine.ts,
                     morphologyCorrection.ts, fadeMargin.ts, sectorGain.ts,
                     antennaCorrection.ts, rssCalculator.ts
    /prediction
      /serving-cell    — servingCellFinder.ts, bestServerMap.ts
      /reverse         — reversePositioning.ts
      /comparison      — comparisonEngine.ts, decisionRules.ts,
                         statisticsEngine.ts
      /auto-suggest    — candidateGenerator.ts, candidateScorer.ts [Phase 2]
      /multi-tech      — multiTechRunner.ts [Phase 3]
    /confidence    — validityChecker.ts, confidenceScorer.ts
    /grid          — gridGenerator.ts, polygonUtils.ts
  /models          — types.ts (all interfaces, enums, type aliases)
  /services        — calculationService.ts, exportService.ts,
                     storageService.ts, kmlExporter.ts, scenarioService.ts,
                     csvImportService.ts
  /utils           — geoUtils.ts, mathUtils.ts, formatters.ts, colorUtils.ts
  /stores          — cellStore.ts, systemStore.ts, sessionStore.ts,
                     scenarioStore.ts, uiSettingsStore.ts
  /constants       — propagationConstants.ts, heatmapColors.ts,
                     decisionThresholds.ts, morphologyParams.ts,
                     fadeMarginTable.ts, confidenceRules.ts, sampleData.ts
  /workers         — propagationWorker.ts
```

## Module Dependencies
```
Module 1 (Serving Cell) -> Propagation Engine + Confidence Engine
Module 2 (Reverse Positioning) -> Propagation Engine + Confidence Engine
Module 3 (Comparison) -> Module 1 + Module 2 + Decision Engine + Statistics
Module 4 (Auto-Suggest) -> Module 3 (runs it in a loop) [Phase 2]
```

## Development Phases (Build in this order)
1. Data model + Constants + Sample data
2. Propagation Engine (Hata + COST-231 + FSPL + Morphology + Fade Margin)
3. Confidence Engine
4. Module 1: Serving Cell Heatmap + Best Server Map
5. Module 2: Reverse Positioning
6. Module 3: Comparison + Decision Engine + Statistics
7. State Management + Persistence (Zustand + IndexedDB)
8. Map UI (Leaflet, toolbar, layers, color profiles, sector fans)
9. Side Panels + Workflows
10. Export + Scenario Manager
11. Live Tuning + Polish
12. Module 4: Auto-Suggest [Phase 2]
13. Multi-Tech Overview [Phase 3]

## Key Decisions
- **Canvas-based grid rectangles** for heatmap rendering (not leaflet.heat)
- **Web Workers** for grid calculations: 10K+ point calculations offloaded
- **Zustand** over Redux: Simpler API, less boilerplate
- **Leaflet** (free, no API key). Mapbox GL JS as optional future upgrade
- **IndexedDB** via idb wrapper for persistence (not localStorage)
- **Vitest** over Jest: Faster, native TypeScript support, Vite-compatible
