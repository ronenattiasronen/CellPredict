# CellPredict — Task Tracker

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
