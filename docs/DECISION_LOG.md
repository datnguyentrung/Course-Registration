# ARCHITECTURE DECISION LOG (ADR)

## ADR-001: Pure Integer / UTC Calendar Date Arithmetic
- **Context**: `new Date('2027-01-14')` followed by local `.getDate()`/`.getDay()` shifts dates across timezones.
- **Decision**: All calendar dates (`YYYY-MM-DD`) are parsed into `{ year, month, day }` and manipulated using `Date.UTC` + `getUTCDay()`.

## ADR-002: Period Profile Configuration Policy
- **Context**: `references/ptit-20262.dataset.json` has `periodDefinitions: null`.
- **Decision**: Production code never hardcodes unverified PTIT period times. Users configure times via `PeriodProfileEditor`. Automated tests use explicitly labeled mock period profiles (`tests/fixtures/mockPeriodProfile.ts`).

## ADR-003: IndexedDB Schema & Derived State Exclusion
- **Context**: Master Prompt Section 7 defines 8 Dexie stores.
- **Decision**: Adopt exact v1 stores. Derived data (occurrences, occupancy segments, conflict results, candidate plans, ranking scores) are computed in memory/worker and never persisted to IndexedDB.

## ADR-004: Isolated Hover Preview & Serialized Auto Save
- **Context**: Table hover preview must not cause full workspace re-renders or mutate selection; async IndexedDB saves must not overwrite newer state.
- **Decision**: Store `hoveredGroupId` and `previewCandidateGroupIds` in `ui.store.ts` separate from `selection.store.ts`, and serialize `plan.repository.ts` writes per `planId` with a monotonic revision token.

## ADR-005: Absolute Normalization in Ranking Engine
- **Context**: Min-max normalization across Top-K results changes scores when K changes.
- **Decision**: Use fixed domain-bounded linear scales (0..100) independent of result set size, and mark criteria without deterministic per-session data (e.g. `campusTransitions` on group-level multi-campus strings) as `unavailable`.
