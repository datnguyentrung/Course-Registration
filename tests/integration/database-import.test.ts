import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/database/database';
import {
  analyzeReplaceImpact,
  deleteDataset,
  getDatasetBundle,
  importDataset,
  listDatasets,
  renameDataset,
} from '../../src/database/repositories/dataset.repository';
import {
  createPlan,
  listPlansByDataset,
  savePlanSelectionQueued,
} from '../../src/database/repositories/plan.repository';
import { setSetting } from '../../src/database/repositories/settings.repository';
import type { DatasetFile } from '../../src/domain/models';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';

describe('IndexedDB Dataset Import & Persistence Integration', () => {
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
  });

  it('imports real ptit-20262.dataset.json atomically and creates a default plan', async () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve('references/ptit-20262.dataset.json'), 'utf8'),
    ) as DatasetFile;

    const { dataset, defaultPlanId } = await importDataset(raw, { mode: 'CREATE' });
    expect(dataset.id).toBe('ptit-20262-d23cnpm05');

    const bundle = await getDatasetBundle(dataset.id);
    expect(bundle).not.toBeNull();
    expect(bundle?.subjects).toHaveLength(6);
    expect(bundle?.groups).toHaveLength(41);
    const totalRules = bundle?.groups.reduce((acc, g) => acc + g.scheduleRules.length, 0);
    expect(totalRules).toBe(194);

    const plans = await listPlansByDataset(dataset.id);
    expect(plans).toHaveLength(1);
    expect(plans[0]?.id).toBe(defaultPlanId);
  });

  it('handles duplicate ID with CLONE_NEW_ID and REPLACE with impact analysis', async () => {
    await importDataset(SMALL_SCHEDULE_FIXTURE, { mode: 'CREATE' });
    const plan = await createPlan(
      SMALL_SCHEDULE_FIXTURE.dataset.id,
      'Test Plan',
      ['SUBJ_A:1:-', 'SUBJ_B:1:-'],
      ['SUBJ_A:1:-'],
    );

    // Clone with new ID
    const cloned = await importDataset(SMALL_SCHEDULE_FIXTURE, {
      mode: 'CLONE_NEW_ID',
      newId: 'mock-small-clone',
      newName: 'Cloned Dataset',
    });
    expect(cloned.dataset.id).toBe('mock-small-clone');
    expect(await listDatasets()).toHaveLength(2);

    // Replace original dataset with a modified version missing SUBJ_B:1:-
    const modified: DatasetFile = {
      ...SMALL_SCHEDULE_FIXTURE,
      groups: SMALL_SCHEDULE_FIXTURE.groups.filter((g) => g.id !== 'SUBJ_B:1:-'),
    };
    const impact = await analyzeReplaceImpact(SMALL_SCHEDULE_FIXTURE.dataset.id, modified);
    expect(impact.totalInvalidatedSelections).toBe(1);
    expect(impact.affectedPlans[0]?.invalidatedSelectedGroupIds).toEqual(['SUBJ_B:1:-']);

    await importDataset(modified, { mode: 'REPLACE' });
    const updatedPlans = await listPlansByDataset(SMALL_SCHEDULE_FIXTURE.dataset.id);
    const updatedPlan = updatedPlans.find((p) => p.id === plan.id);
    expect(updatedPlan?.selectedGroupIds).toEqual(['SUBJ_A:1:-']);
  });

  it('renames and atomically cascade-deletes dataset and all dependent records', async () => {
    const { dataset, defaultPlanId } = await importDataset(SMALL_SCHEDULE_FIXTURE, {
      mode: 'CREATE',
    });
    await setSetting('activeDatasetId', dataset.id);
    await setSetting('activePlanId', defaultPlanId);
    await savePlanSelectionQueued(defaultPlanId, ['SUBJ_A:1:-'], [], 1);

    await renameDataset(dataset.id, 'Renamed Fixture');
    const renamed = await getDatasetBundle(dataset.id);
    expect(renamed?.dataset.name).toBe('Renamed Fixture');

    const { nextActiveDatasetId } = await deleteDataset(dataset.id);
    expect(nextActiveDatasetId).toBeNull();
    expect(await db.subjects.count()).toBe(0);
    expect(await db.courseGroups.count()).toBe(0);
    expect(await db.scheduleRules.count()).toBe(0);
    expect(await db.schedulePlans.count()).toBe(0);
  });
});
