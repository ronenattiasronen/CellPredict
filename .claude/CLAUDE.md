# CellPredict — Project Instructions for Claude Code

## What This Project Is
CellPredict is an RF coverage prediction and analysis tool for cellular geolocation (CSS) positioning.
It uses Okumura-Hata / COST-231 propagation models to predict signal strengths and determine
optimal deployment positions for Cell Site Simulator systems.

## Spec Location
The full system specification is at: `../CellPredict-System-Specification-EN.md` in the parent directory.
When in doubt about any feature, requirement, or formula — consult the spec.

## Key Skills Available
You have 4 custom domain skills installed in `.claude/skills/`:
- `rf-propagation` — All propagation formulas, valid ranges, common bugs
- `cell-reselection` — 2G/3G/4G decision rules, Qhyst logic
- `cellpredict-data-model` — TypeScript interfaces, enums, types
- `cellpredict-architecture` — Project structure, module dependencies, tech stack

**Always check these skills before implementing propagation, decision, or data model code.**

## Development Rules
1. **TDD is mandatory** for all `/modules` code. Write failing test first, then implement.
2. **TypeScript strict mode** — no `any` types, no implicit returns.
3. **Units matter** — Hata uses km for distance, FSPL uses meters. Always verify.
4. All propagation functions must return a `ConfidenceCheck` alongside the result.
5. Web Workers for any computation involving grid iteration (>100 points).
6. Use Zustand for state. One store per domain (cells, systems, sessions, scenarios, uiSettings).
7. Use shadcn/ui for all UI components. Tailwind for custom styling.
8. Recharts for statistics charts (histogram, bar charts).
9. Turf.js for all geospatial operations (distance, bearing, point-in-polygon, area).

## Testing
- Run tests: `npm run test`
- Run single test: `npx vitest run path/to/test.ts`
- Type check: `npm run typecheck`
- Lint: `npm run lint`

## Commit Style
Use conventional commits: `feat:`, `fix:`, `test:`, `refactor:`, `docs:`

## Session Recovery
Read `docs/TASKS.md` (current sprint and NEXT-ACTION) and `docs/BUILD-LOG.md` (original build phases). Resume from the next uncompleted task.
