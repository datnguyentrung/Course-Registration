# TEST PLAN — Course Schedule Planner

## 1. Unit Tests (`tests/unit/`)
- `dataset-schema.test.ts`: Validate `references/ptit-20262.dataset.json`, reject invalid schemaVersion, duplicate IDs, missing subjectCode, invalid ISO date (`2027-02-30`), invalid weekday/period, check warnings.
- `normalization.test.ts`: Date math without UTC shift, `WEEKLY` (`14/01/2027..28/01/2027` → `14/01, 21/01, 28/01`), `ONCE`, Period mapping, incomplete profile detection.
- `conflict-occupancy.test.ts`: Sweep-line `[start, end)`, partial overlap, touching intervals, same-day non-overlapping, same-time different-day, BR-01/BR-02/BR-07/BR-15/BR-18.
- `scheduling-ranking.test.ts`: Brute-force oracle comparison on small fixtures, Hard Constraints, Locked Groups, No-Solution diagnosis, Ranking unavailable criteria, zero-weight safety, determinism.

## 2. Integration Tests (`tests/integration/`)
- `database-import.test.ts`: Import → IndexedDB → Reload restore → Duplicate ID (Clone/Replace) → Cascade Delete.
- `selection-conflict.test.ts`: Selection store → Occupancy/Conflict → Plan stats.
- `plan-management.test.ts`: Plan CRUD, Duplicate independence, Undo/Redo, Race-safe Auto Save.

## 3. E2E Tests (`tests/e2e/`) — 36 Mandatory Scenarios
- `dataset.spec.ts`: E2E-01, E2E-02, E2E-03, E2E-04, E2E-05, E2E-35, E2E-36.
- `calendar-table.spec.ts`: E2E-06, E2E-07, E2E-08, E2E-09.
- `selection-conflict.spec.ts`: E2E-10..E2E-20.
- `plans.spec.ts`: E2E-21..E2E-26.
- `auto-scheduling.spec.ts`: E2E-27..E2E-34.
