# NRR Lab — PRD

## Original problem statement
"What-If" Tournament Qualification & NRR Simulator for league/group-stage cricket (BCA 5th-sem minor project). Sample 6-team group + custom create/edit; exact NRR engine (all-out = full quota), tie-breakers Points→Wins→NRR→H2H, no-results; per-fixture what-if (winner/NR/reset, runs margin or chase overs) with instant standings, NRR deltas and Qualified/Contention/Eliminated; Target Threshold Finder; saved scenarios, reset to actuals, export JSON/text; "How NRR is computed" modal. FastAPI + Pydantic + MongoDB, dark slate sports-analytics UI.

## User choices
ODI (50 overs) · Top 2 qualify · Email + password login (Emergent-managed Clerk)

## Architecture
- backend/nrr_engine.py: pure engine (balls-based overs, standings, tie-breakers, qualification enumeration over 3^n remaining outcomes, threshold search)
- backend/server.py: REST — /api/tournaments (CRUD, /sample), /simulate, /threshold, /export, /scenarios CRUD; all user-scoped via Clerk require_user
- backend/seed.py: Champions Group Stage 2026 sample (9 done incl. 1 NR, 6 upcoming) + presets "Favorite Sweep", "Upsets + Rainouts", seeded on first load per user
- frontend: Landing, Clerk sign-in/up, Dashboard (TopBar, StatsStrip, PointsTable, FixturePanel/FixtureCard, ThresholdSheet, ScenarioSheet, ExplainerDialog, EditorDialog/FixtureEditor)

## Implemented (2026-12-22)
- All core features above; testing iteration 1 run; fixed: tournament-switch race, threshold apply using stale score, editor batting-order corruption on team change

## Backlog
- P1: open review findings (session revocation check, CORS origins, ties shown in NR column, qualification ignoring locked NRR, duplicate seed race, double-submit on save scenario, confirm deletes, chase defaults for short formats)
- P2: shareable read-only links, NRR trend chart, URL-based tournament/scenario selection
