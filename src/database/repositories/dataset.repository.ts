import type {
  CourseGroup,
  DatasetBundle,
  DatasetFile,
  SchedulePlan,
  StoredDatasetMetadata,
} from '../../domain/models';
import {
  db,
  type StoredCourseGroup,
  type StoredScheduleRule,
  type StoredSubject,
} from '../database';

export type ImportMode = 'CREATE' | 'CLONE_NEW_ID' | 'REPLACE';

export interface ImportDatasetOptions {
  mode: ImportMode;
  newId?: string;
  newName?: string;
}

export interface ReplaceImpactItem {
  planId: string;
  planName: string;
  invalidatedSelectedGroupIds: string[];
  invalidatedLockedGroupIds: string[];
}

export interface ReplaceImpactAnalysis {
  datasetId: string;
  affectedPlans: ReplaceImpactItem[];
  totalInvalidatedSelections: number;
}

export async function listDatasets(): Promise<StoredDatasetMetadata[]> {
  return db.datasets.orderBy('updatedAt').reverse().toArray();
}

export async function getDatasetMetadata(
  datasetId: string,
): Promise<StoredDatasetMetadata | undefined> {
  return db.datasets.get(datasetId);
}

export async function getDatasetBundle(datasetId: string): Promise<DatasetBundle | null> {
  const dataset = await db.datasets.get(datasetId);
  if (!dataset) return null;

  const [storedSubjects, storedGroups, storedRules] = await Promise.all([
    db.subjects.where('datasetId').equals(datasetId).toArray(),
    db.courseGroups.where('datasetId').equals(datasetId).toArray(),
    db.scheduleRules.where('datasetId').equals(datasetId).toArray(),
  ]);

  const rulesByGroup = new Map<string, StoredScheduleRule[]>();
  for (const rule of storedRules) {
    const list = rulesByGroup.get(rule.groupId);
    if (list) {
      list.push(rule);
    } else {
      rulesByGroup.set(rule.groupId, [rule]);
    }
  }

  const groups: CourseGroup[] = storedGroups.map((g) => {
    const groupRules = (rulesByGroup.get(g.id) ?? []).map((r) => ({
      id: r.id,
      weekday: r.weekday,
      periodStart: r.periodStart,
      periodEnd: r.periodEnd,
      teacher: r.teacher,
      startDate: r.startDate,
      endDate: r.endDate,
      recurrence: r.recurrence,
      type: r.type,
      ...(r.sourceRow !== undefined ? { sourceRow: r.sourceRow } : {}),
      ...(r.rawText !== undefined ? { rawText: r.rawText } : {}),
      ...(r.exceptionDates !== undefined ? { exceptionDates: r.exceptionDates } : {}),
    }));
    return {
      id: g.id,
      subjectCode: g.subjectCode,
      group: g.group,
      subgroup: g.subgroup,
      className: g.className,
      sourceG: g.sourceG,
      sourceH: g.sourceH,
      roomText: g.roomText,
      locationText: g.locationText,
      ...(g.sourceRow !== undefined ? { sourceRow: g.sourceRow } : {}),
      scheduleRules: groupRules,
    };
  });

  const subjects = storedSubjects.map((s) => ({
    code: s.code,
    name: s.name,
    credits: s.credits,
  }));

  return {
    dataset,
    subjects,
    groups,
  };
}

export async function analyzeReplaceImpact(
  datasetId: string,
  newFile: DatasetFile,
): Promise<ReplaceImpactAnalysis> {
  const plans = await db.schedulePlans.where('datasetId').equals(datasetId).toArray();
  const newGroupIds = new Set(newFile.groups.map((g) => g.id));

  const affectedPlans: ReplaceImpactItem[] = [];
  let totalInvalidatedSelections = 0;

  for (const plan of plans) {
    const invalidatedSelectedGroupIds = plan.selectedGroupIds.filter((id) => !newGroupIds.has(id));
    const invalidatedLockedGroupIds = plan.lockedGroupIds.filter((id) => !newGroupIds.has(id));
    if (invalidatedSelectedGroupIds.length > 0 || invalidatedLockedGroupIds.length > 0) {
      totalInvalidatedSelections += invalidatedSelectedGroupIds.length;
      affectedPlans.push({
        planId: plan.id,
        planName: plan.name,
        invalidatedSelectedGroupIds,
        invalidatedLockedGroupIds,
      });
    }
  }

  return {
    datasetId,
    affectedPlans,
    totalInvalidatedSelections,
  };
}

export async function importDataset(
  file: DatasetFile,
  options: ImportDatasetOptions = { mode: 'CREATE' },
): Promise<{ dataset: StoredDatasetMetadata; defaultPlanId: string }> {
  const targetId =
    options.mode === 'CLONE_NEW_ID' && options.newId ? options.newId.trim() : file.dataset.id;
  const targetName =
    options.newName && options.newName.trim().length > 0
      ? options.newName.trim()
      : file.dataset.name;

  if (!targetId) {
    throw new Error('Dataset ID không được để trống.');
  }

  const now = new Date().toISOString();

  return db.transaction(
    'rw',
    [
      db.datasets,
      db.subjects,
      db.courseGroups,
      db.scheduleRules,
      db.schedulePlans,
      db.appSettings,
    ],
    async () => {
      const existing = await db.datasets.get(targetId);

      if (existing && options.mode !== 'REPLACE') {
        throw new Error(`Dataset với ID "${targetId}" đã tồn tại.`);
      }

      if (existing && options.mode === 'REPLACE') {
        await db.subjects.where('datasetId').equals(targetId).delete();
        await db.courseGroups.where('datasetId').equals(targetId).delete();
        await db.scheduleRules.where('datasetId').equals(targetId).delete();

        // Clean up invalidated group IDs from existing plans
        const validGroupIds = new Set(file.groups.map((g) => g.id));
        const existingPlans = await db.schedulePlans.where('datasetId').equals(targetId).toArray();
        for (const plan of existingPlans) {
          const nextSelected = plan.selectedGroupIds.filter((id) => validGroupIds.has(id));
          const nextLocked = plan.lockedGroupIds.filter((id) => validGroupIds.has(id));
          if (
            nextSelected.length !== plan.selectedGroupIds.length ||
            nextLocked.length !== plan.lockedGroupIds.length
          ) {
            await db.schedulePlans.put({
              ...plan,
              selectedGroupIds: nextSelected,
              lockedGroupIds: nextLocked,
              updatedAt: now,
            });
          }
        }
      }

      const storedMeta: StoredDatasetMetadata = {
        ...file.dataset,
        id: targetId,
        name: targetName,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      await db.datasets.put(storedMeta);

      const storedSubjects: StoredSubject[] = file.subjects.map((s) => ({
        ...s,
        datasetId: targetId,
      }));
      await db.subjects.bulkPut(storedSubjects);

      const storedGroups: StoredCourseGroup[] = [];
      const storedRules: StoredScheduleRule[] = [];

      for (const g of file.groups) {
        const { scheduleRules, ...groupRest } = g;
        storedGroups.push({
          ...groupRest,
          datasetId: targetId,
        });
        for (const r of scheduleRules) {
          storedRules.push({
            ...r,
            datasetId: targetId,
            groupId: g.id,
          });
        }
      }

      await db.courseGroups.bulkPut(storedGroups);
      if (storedRules.length > 0) {
        await db.scheduleRules.bulkPut(storedRules);
      }

      // Ensure at least one default plan exists for this dataset
      const existingPlans = await db.schedulePlans.where('datasetId').equals(targetId).toArray();
      let defaultPlanId: string;
      if (existingPlans.length === 0) {
        defaultPlanId = `plan-${targetId}-default-${Date.now()}`;
        const defaultPlan: SchedulePlan = {
          id: defaultPlanId,
          datasetId: targetId,
          name: 'Phương án 1',
          selectedGroupIds: [],
          lockedGroupIds: [],
          createdAt: now,
          updatedAt: now,
        };
        await db.schedulePlans.put(defaultPlan);
      } else {
        defaultPlanId = existingPlans[0].id;
      }

      return { dataset: storedMeta, defaultPlanId };
    },
  );
}

export async function renameDataset(datasetId: string, newName: string): Promise<void> {
  const trimmed = newName.trim();
  if (!trimmed) {
    throw new Error('Tên Dataset không được để trống.');
  }
  await db.datasets.update(datasetId, {
    name: trimmed,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteDataset(datasetId: string): Promise<{ nextActiveDatasetId: string | null }> {
  return db.transaction(
    'rw',
    [
      db.datasets,
      db.subjects,
      db.courseGroups,
      db.scheduleRules,
      db.schedulePlans,
      db.preferences,
      db.appSettings,
    ],
    async () => {
      await db.subjects.where('datasetId').equals(datasetId).delete();
      await db.courseGroups.where('datasetId').equals(datasetId).delete();
      await db.scheduleRules.where('datasetId').equals(datasetId).delete();
      await db.schedulePlans.where('datasetId').equals(datasetId).delete();
      await db.preferences.where('datasetId').equals(datasetId).delete();
      await db.datasets.delete(datasetId);

      const activeSetting = await db.appSettings.get('activeDatasetId');
      let nextActiveDatasetId =
        typeof activeSetting?.value === 'string' ? activeSetting.value : null;

      if (nextActiveDatasetId === datasetId) {
        const remaining = await db.datasets.orderBy('updatedAt').reverse().first();
        nextActiveDatasetId = remaining?.id ?? null;
        await db.appSettings.put({ key: 'activeDatasetId', value: nextActiveDatasetId });

        if (nextActiveDatasetId) {
          const nextPlan = await db.schedulePlans
            .where('datasetId')
            .equals(nextActiveDatasetId)
            .first();
          await db.appSettings.put({
            key: 'activePlanId',
            value: nextPlan?.id ?? null,
          });
        } else {
          await db.appSettings.put({ key: 'activePlanId', value: null });
        }
      }

      return { nextActiveDatasetId };
    },
  );
}
