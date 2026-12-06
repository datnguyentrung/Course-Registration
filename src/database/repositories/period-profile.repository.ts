import type { PeriodProfile } from '../../domain/models';
import { db } from '../database';

export async function listPeriodProfiles(): Promise<PeriodProfile[]> {
  const profiles = await db.periodProfiles.toArray();
  return profiles.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getPeriodProfile(id: string): Promise<PeriodProfile | undefined> {
  return db.periodProfiles.get(id);
}

export async function savePeriodProfile(profile: PeriodProfile): Promise<void> {
  await db.periodProfiles.put({
    ...profile,
    periods: [...profile.periods].sort((a, b) => a.period - b.period),
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePeriodProfile(id: string): Promise<void> {
  await db.periodProfiles.delete(id);
}
