import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/database/database';
import { importDataset } from '../../src/database/repositories/dataset.repository';
import {
  flushPlanWrites,
  getPlan,
  savePlanSelectionQueued,
} from '../../src/database/repositories/plan.repository';
import { useSelectionStore } from '../../src/stores/selection.store';
import { useWorkspaceStore } from '../../src/stores/workspace.store';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';

describe('Plan Management, Independence & Race-Safe Persistence', () => {
  beforeEach(async () => {
    await Promise.all([
      db.datasets.clear(),
      db.subjects.clear(),
      db.courseGroups.clear(),
      db.scheduleRules.clear(),
      db.periodProfiles.clear(),
      db.schedulePlans.clear(),
      db.preferences.clear(),
      db.appSettings.clear(),
    ]);
    useWorkspaceStore.setState({
      initialized: false,
      loading: false,
      error: null,
      datasets: [],
      activeDataset: null,
      periodProfiles: [],
      activePeriodProfileId: null,
      plans: [],
      activePlanId: null,
    });
  });

  it('keeps duplicated plans independent (BR-09) and restores active plan after reload', async () => {
    const { dataset, defaultPlanId } = await importDataset(SMALL_SCHEDULE_FIXTURE, {
      mode: 'CREATE',
    });
    await useWorkspaceStore.getState().bootstrap();
    await useWorkspaceStore.getState().switchDataset(dataset.id, defaultPlanId);

    // Select SUBJ_A:1:- in plan 1
    useSelectionStore.getState().selectGroup('SUBJ_A:1:-', 'SUBJ_A');
    await savePlanSelectionQueued(defaultPlanId, ['SUBJ_A:1:-'], [], 1);
    await flushPlanWrites(defaultPlanId);

    // Duplicate plan 1
    const copy = await useWorkspaceStore.getState().duplicatePlanById(defaultPlanId, 'Plan Copy');
    expect(copy).not.toBeNull();
    expect(copy?.selectedGroupIds).toEqual(['SUBJ_A:1:-']);

    // Switch to copy and modify it
    await useWorkspaceStore.getState().switchPlan(copy!.id);
    useSelectionStore.getState().selectGroup('SUBJ_A:2:-', 'SUBJ_A');
    await savePlanSelectionQueued(copy!.id, ['SUBJ_A:2:-'], [], 1);
    await flushPlanWrites(copy!.id);

    // Original plan 1 must remain untouched
    const orig = await getPlan(defaultPlanId);
    expect(orig?.selectedGroupIds).toEqual(['SUBJ_A:1:-']);

    // Simulate reload via bootstrap()
    await useWorkspaceStore.getState().bootstrap();
    expect(useWorkspaceStore.getState().activePlanId).toBe(copy!.id);
    expect(useSelectionStore.getState().selectionMap).toEqual({ SUBJ_A: 'SUBJ_A:2:-' });
  });

  it('prevents out-of-order async saves from overwriting newer revisions', async () => {
    const { defaultPlanId } = await importDataset(SMALL_SCHEDULE_FIXTURE, { mode: 'CREATE' });

    // Queue revision 1, then revision 2, then stale revision 1 again
    const p1 = savePlanSelectionQueued(defaultPlanId, ['SUBJ_A:1:-'], [], 1);
    const p2 = savePlanSelectionQueued(defaultPlanId, ['SUBJ_A:2:-', 'SUBJ_B:2:-'], [], 2);
    const pStale = savePlanSelectionQueued(defaultPlanId, ['SUBJ_A:1:-'], [], 1);

    await Promise.all([p1, p2, pStale]);
    await flushPlanWrites(defaultPlanId);

    const saved = await getPlan(defaultPlanId);
    expect(saved?.selectedGroupIds).toEqual(['SUBJ_A:2:-', 'SUBJ_B:2:-']);
  });
});
