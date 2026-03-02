# CellPredict — Improvements Tracker

## Overview
Three improvements implemented successfully.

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
