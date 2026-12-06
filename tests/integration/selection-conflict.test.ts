import { beforeEach, describe, expect, it } from 'vitest';
import {
  detectConflicts,
  evaluateCandidateGroupConflict,
} from '../../src/domain/engines/conflict.engine';
import { OccurrenceCache } from '../../src/domain/engines/recurrence.engine';
import { useSelectionStore } from '../../src/stores/selection.store';
import { MOCK_TEST_PERIOD_PROFILE } from '../fixtures/mockPeriodProfile';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';

describe('Selection Store & Conflict Integration', () => {
  const cache = new OccurrenceCache();
  const normMap = cache.getNormalizedMap(
    SMALL_SCHEDULE_FIXTURE.dataset.id,
    SMALL_SCHEDULE_FIXTURE.groups,
    MOCK_TEST_PERIOD_PROFILE,
  );

  beforeEach(() => {
    useSelectionStore.setState({
      selectionMap: {},
      lockedGroupIds: [],
      past: [],
      future: [],
      revision: 0,
      activePlanId: 'test-plan',
    });
  });

  it('enforces BR-01, BR-02, BR-17 (Undo/Redo), and BR-18 (lock sync on replace/deselect)', () => {
    const store = useSelectionStore.getState();

    // Lock SUBJ_A:1:-
    store.toggleLockGroup('SUBJ_A:1:-', 'SUBJ_A');
    expect(useSelectionStore.getState().selectionMap).toEqual({ SUBJ_A: 'SUBJ_A:1:-' });
    expect(useSelectionStore.getState().lockedGroupIds).toEqual(['SUBJ_A:1:-']);

    // Replace with SUBJ_A:2:- -> old lock on SUBJ_A:1:- must be removed (BR-02, BR-18)
    useSelectionStore.getState().toggleGroup('SUBJ_A:2:-', 'SUBJ_A');
    expect(useSelectionStore.getState().selectionMap).toEqual({ SUBJ_A: 'SUBJ_A:2:-' });
    expect(useSelectionStore.getState().lockedGroupIds).toEqual([]);

    // Undo restores SUBJ_A:1:- and its lock (BR-17)
    useSelectionStore.getState().undo();
    expect(useSelectionStore.getState().selectionMap).toEqual({ SUBJ_A: 'SUBJ_A:1:-' });
    expect(useSelectionStore.getState().lockedGroupIds).toEqual(['SUBJ_A:1:-']);

    // Redo restores SUBJ_A:2:-
    useSelectionStore.getState().redo();
    expect(useSelectionStore.getState().selectionMap).toEqual({ SUBJ_A: 'SUBJ_A:2:-' });

    // Deselect SUBJ_A:2:- (BR-04)
    useSelectionStore.getState().toggleGroup('SUBJ_A:2:-', 'SUBJ_A');
    expect(useSelectionStore.getState().selectionMap).toEqual({});
  });

  it('computes unique-subject credits (BR-07) and BR-15 compatibility', () => {
    const store = useSelectionStore.getState();
    store.selectGroup('SUBJ_A:1:-', 'SUBJ_A');
    store.selectGroup('SUBJ_B:1:-', 'SUBJ_B'); // conflicts with SUBJ_A:1:-

    const state = useSelectionStore.getState();
    const subjMap = new Map(SMALL_SCHEDULE_FIXTURE.subjects.map((s) => [s.code, s]));
    const credits = Object.keys(state.selectionMap).reduce(
      (sum, code) => sum + (subjMap.get(code)?.credits ?? 0),
      0,
    );
    expect(credits).toBe(6);

    const occs = Object.values(state.selectionMap).flatMap(
      (gid) => normMap.get(gid)?.occurrences ?? [],
    );
    const conflicts = detectConflicts(occs);
    expect(conflicts.conflictCount).toBeGreaterThan(0);

    // SUBJ_B:2:- is compatible with SUBJ_A:1:- even though SUBJ_B:1:- is currently selected (BR-15)
    const evalB2 = evaluateCandidateGroupConflict(
      'SUBJ_B:2:-',
      'SUBJ_B',
      state.selectionMap,
      normMap,
    );
    expect(evalB2.hasConflict).toBe(false);
  });
});
