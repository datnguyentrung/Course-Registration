import type { SchedulePlan } from '../../domain/models';
import { db } from '../database';

// Serialized per-plan write queue & monotonic revision counter to prevent async race conditions
const planWriteQueues = new Map<string, Promise<void>>();
const planLatestRevision = new Map<string, number>();

export async function listPlansByDataset(datasetId: string): Promise<SchedulePlan[]> {
  const plans = await db.schedulePlans.where('datasetId').equals(datasetId).toArray();
  return plans.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getPlan(planId: string): Promise<SchedulePlan | undefined> {
  return db.schedulePlans.get(planId);
}

export async function createPlan(
  datasetId: string,
  name: string,
  selectedGroupIds: string[] = [],
  lockedGroupIds: string[] = [],
): Promise<SchedulePlan> {
  const now = new Date().toISOString();
  const plan: SchedulePlan = {
    id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    datasetId,
    name: name.trim() || 'Phương án mới',
    selectedGroupIds: [...selectedGroupIds],
    lockedGroupIds: [...lockedGroupIds],
    createdAt: now,
    updatedAt: now,
  };
  await db.schedulePlans.put(plan);
  return plan;
}

export async function renamePlan(planId: string, newName: string): Promise<void> {
  const trimmed = newName.trim();
  if (!trimmed) {
    throw new Error('Tên phương án không được để trống.');
  }
  await db.schedulePlans.update(planId, {
    name: trimmed,
    updatedAt: new Date().toISOString(),
  });
}

export async function duplicatePlan(planId: string, newName?: string): Promise<SchedulePlan> {
  const source = await db.schedulePlans.get(planId);
  if (!source) {
    throw new Error('Không tìm thấy phương án nguồn để nhân bản.');
  }
  return createPlan(
    source.datasetId,
    newName?.trim() || `${source.name} (Bản sao)`,
    [...source.selectedGroupIds],
    [...source.lockedGroupIds],
  );
}

export async function deletePlan(planId: string): Promise<void> {
  await db.schedulePlans.delete(planId);
}

export function savePlanSelectionQueued(
  planId: string,
  selectedGroupIds: string[],
  lockedGroupIds: string[],
  revision: number,
): Promise<void> {
  const prevLatest = planLatestRevision.get(planId) ?? 0;
  if (revision < prevLatest) {
    return Promise.resolve();
  }
  planLatestRevision.set(planId, revision);

  const selectedSnapshot = [...selectedGroupIds];
  const lockedSnapshot = [...lockedGroupIds];

  const previousPromise = planWriteQueues.get(planId) ?? Promise.resolve();
  const nextPromise = previousPromise
    .catch(() => undefined)
    .then(async () => {
      // Skip stale write if a newer revision was queued while waiting
      if ((planLatestRevision.get(planId) ?? 0) > revision) {
        return;
      }
      await db.schedulePlans.update(planId, {
        selectedGroupIds: selectedSnapshot,
        lockedGroupIds: lockedSnapshot,
        updatedAt: new Date().toISOString(),
      });
    });

  planWriteQueues.set(planId, nextPromise);
  return nextPromise;
}

export async function flushPlanWrites(planId?: string): Promise<void> {
  if (planId) {
    await (planWriteQueues.get(planId) ?? Promise.resolve());
    return;
  }
  await Promise.all(Array.from(planWriteQueues.values()));
}
