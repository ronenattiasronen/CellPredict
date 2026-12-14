# CellPredict

A browser-based tool for cellular coverage prediction and geolocation planning. Load cell-tower
data, draw an area on the map, and CellPredict predicts signal strength at every point, shows
which tower serves it, and works out from where a mobile cellular system's signal would reach a
target. Terrain and buildings are taken into account, every result carries a confidence rating,
and any point on the map can be opened to see its serving cell, signal and neighbors.

All computation runs in the browser. Projects are saved locally (IndexedDB), with optional cloud
sync through Supabase.

![Best-server map over central Tel Aviv: each grid point is colored by predicted signal strength from the serving cell](docs/screenshots/best-server-map.png)

*Best-server map, 50 m grid over central Tel Aviv, 100 sample cells. Each grid point is colored
by the predicted signal strength of the tower that serves it.*

![Clicking a grid point shows its serving cell, signal strength, confidence and the strongest neighbor cells](docs/screenshots/point-breakdown.png)

*Clicking any grid point shows its serving cell, received signal, confidence level and the
strongest neighbor cells, plus area statistics and CSV, KML and JSON export.*

## What it does

- **Best-server map.** For every point in a drawn area: which tower serves it and how strong the
  signal is, as a color heatmap.
- **Reverse positioning.** For a chosen target location, maps every position from which a
  mobile system's signal would reach it.
- **System vs. network comparison.** At each point, decides whether a phone would reselect to the
  mobile system rather than stay on its serving cell, using 2G, 3G and 4G cell-reselection rules.
  Reports success rate, margin percentiles and an area breakdown.
- **Confidence engine.** Checks every input against the valid range of the model in use and tags
  each result high, medium or low. The reasons are kept with the result and included in the JSON
  export.
- **Point inspection.** Any grid point shows its serving cell, received signal, decision margin,
  confidence and strongest neighbors. At the target, Module 3 also shows which decision conditions
  passed or failed.
- **Terrain and buildings.** Elevation tiles add hill-blocking (diffraction) loss. OpenStreetMap
  building footprints add wall and obstruction loss. About 1.3 million buildings covering Israel
  can be imported once into the browser's local database.
- **Workflow.** Multi-project dashboard, several named areas and deployment points per project,
  draggable target and deployment markers, scenario manager (save, rank, compare), CSV import
  with row-level validation, CSV / JSON / KML (Google Earth) export, coordinates in DD, DMS, UTM
  and MGRS.

## RF and geospatial engineering

- **Propagation models:** Okumura-Hata below 1500 MHz and COST-231 Hata above it (validated to
  2000 MHz; higher bands are flagged as lower confidence), free-space path loss for links under
  200 m, and a low-antenna correction for masts under 10 m. Plus mobile antenna-height
  correction, morphology corrections (dense urban to rural), fade margin by reliability level
  (50–99%) and sector antenna gain.
- **Terrain diffraction:** ITU-R P.526 knife-edge loss along sampled elevation profiles, using
  Terrarium elevation tiles decoded from PNG pixels.
- **Building loss:** ray–polygon intersection with per-material attenuation (concrete, glass,
  wood, mixed), capped at realistic totals.
- **Cell reselection rules:** 2G, the system must be stronger than the Nth-strongest cell
  (configurable, default 4th). 3G and 4G, the system must exceed the serving cell plus its
  hysteresis (Qhyst), with an editable comparison rule.
- **Geospatial:** grids down to 5 m spacing clipped to polygons, Web Mercator tile math, UTM and
  MGRS conversion.

## Problems worth mentioning

- **Out-of-memory crash on large analyses.** Fixed with chunked async computation and a progress
  bar, a 50,000-point grid cap, pruning to the 10 strongest neighbor cells per point, streamed
  terrain-tile lookup, and removing duplicated state.
- **Physically impossible results** (median margin of −362 dB). Traced to uncapped building loss
  and a low-antenna penalty applied beyond the model's 20 km validity range. Both were capped in
  line with RF engineering practice.
- **Buildings silently ignored after the 1.3M-building import.** Two tile grids were offset by
  0.05° and a floating-point rounding error made lookups miss. Fixed with one shared, exactly
  aligned grid.
- **Projects lost on reload.** React StrictMode's double mount was saving empty state over real
  data. Fixed with load guards and debounced save-on-change.

Root causes are logged in [`docs/IMPROVEMENTS-TRACKER.md`](docs/IMPROVEMENTS-TRACKER.md) and
[`docs/TASKS.md`](docs/TASKS.md).

## Tech stack

| Area | Technologies |
|---|---|
| Language | TypeScript 5.9, strict mode, no `any` |
| Front end | React 19, React Router 7, Tailwind CSS 4 |
| State | Zustand 5, one store per domain |
| Maps and GIS | Leaflet + react-leaflet, Turf.js, proj4, mgrs, custom HTML5 Canvas heatmap layers |
| Geodata | OpenStreetMap tiles and Overpass API (buildings), Mapzen Terrain Tiles on AWS (elevation) |
| Storage | IndexedDB via `idb` with versioned schema migrations; optional Supabase (PostgreSQL, Row-Level Security) |
| Build and quality | Vite 7, ESLint 9, Vitest 4 |

## How it was built

I'm a product owner and RF/cellular domain specialist, not a software developer. I built
CellPredict between February and April 2026 by writing the specification and directing an AI
coding agent ([Claude Code](https://claude.com/claude-code)), which wrote the code.

- **Spec first.** Before any code I wrote a full system specification (data model, four
  functional modules, UI workflows, confidence and explainability principles, known model
  limitations, phased roadmap) and a build guide for the agent. These are kept outside this
  repository.
- **Domain knowledge as agent skills.** Four custom Claude Code skills in
  [`.claude/skills/`](.claude/skills/) hold the propagation formulas, cell-reselection rules, data
  model and architecture rules, so the agent applies them the same way every session. Project
  rules are in [`.claude/CLAUDE.md`](.claude/CLAUDE.md).
- **Test-first calculation code.** Every propagation, confidence and decision module was written
  test-first. The suite has 374 automated tests in 35 files.
- **Tracked delivery.** A setup phase plus 13 build phases, then improvement sessions and sprints, each with
  acceptance steps (tests, type-check, build, smoke test). See [`docs/`](docs/).

My role: product definition, RF domain expertise, system design, prioritization, and testing
every change in the running app.

## Run it locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run test       # 374 tests
npm run typecheck
npm run build
```

Then create a project, load sample cells and sample systems, draw an area with the Polygon tool
(double-click to close it) and run Module 1.

Cloud sync is optional. Without configuration the app stores everything in the browser. To enable
it, copy `.env.example` to `.env.local`, fill in a Supabase URL and anon key, and run
`supabase-migration.sql` in the Supabase SQL editor.

## Project structure

```
src/
  modules/      Pure calculation engines (propagation, confidence, grid, prediction modules)
  models/       TypeScript types
  constants/    Model constants, defaults, sample data
  utils/        Math, geo and coordinate-format helpers
  stores/       Zustand stores, one per domain
  services/     Storage, import/export, terrain and building data
  components/   Map, panels, toolbar, dashboard
  __tests__/    Vitest suites for modules, services, utils and constants
docs/           Task tracker, improvement log, original build log, screenshots
.claude/        Agent rules and custom domain skills
```

## Status and limits

The calculation engines, map UI, analysis modules, terrain and building loss, persistence and
export all work. Not built yet: PDF report export, background (Web Worker) computation, UI for
the auto-suggest and multi-technology engines, confidence badges on the map.

Predictions come from empirical models with stated validity ranges. They are planning estimates,
not field measurements.
