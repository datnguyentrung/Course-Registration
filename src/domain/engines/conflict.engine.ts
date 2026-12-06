import type {
  ConflictPair,
  ConflictSummaryData,
  ScheduleOccurrence,
  SelectionMap,
} from '../models';
import { computeOccupancySegments } from './occupancy.engine';
import type { GroupNormalizationResult } from './recurrence.engine';

export function doOccurrencesOverlap(a: ScheduleOccurrence, b: ScheduleOccurrence): boolean {
  return a.date === b.date && a.startMinute < b.endMinute && b.startMinute < a.endMinute;
}

export function detectConflicts(occurrences: readonly ScheduleOccurrence[]): ConflictSummaryData {
  const segments = computeOccupancySegments(occurrences);
  const conflictSegments = segments.filter((s) => s.occupancyCount >= 2);

  let totalConflictMinutes = 0;
  const conflictingGroupIds = new Set<string>();
  for (const seg of conflictSegments) {
    totalConflictMinutes += seg.endMinute - seg.startMinute;
    for (const gid of seg.groupIds) {
      conflictingGroupIds.add(gid);
    }
  }

  // Compute distinct conflicting occurrence pairs
  const byDate = new Map<string, ScheduleOccurrence[]>();
  for (const occ of occurrences) {
    const list = byDate.get(occ.date);
    if (list) list.push(occ);
    else byDate.set(occ.date, [occ]);
  }

  const conflictPairs: ConflictPair[] = [];
  for (const [date, dayOccs] of byDate.entries()) {
    if (dayOccs.length < 2) continue;
    const sorted = [...dayOccs].sort((a, b) => a.startMinute - b.startMinute);
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j];
        if (b.startMinute >= a.endMinute) break;
        conflictPairs.push({
          date,
          startMinute: Math.max(a.startMinute, b.startMinute),
          endMinute: Math.min(a.endMinute, b.endMinute),
          occurrenceA: a,
          occurrenceB: b,
        });
      }
    }
  }

  return {
    segments,
    conflictSegments,
    conflictPairs,
    totalConflictMinutes,
    conflictCount: conflictSegments.length,
    conflictingGroupIds,
  };
}

/**
 * Evaluates whether selecting `candidateGroupId` would conflict with the current selection.
 * Enforces BR-15: excludes any currently selected group belonging to the same subjectCode.
 */
export function evaluateCandidateGroupConflict(
  candidateGroupId: string,
  candidateSubjectCode: string,
  selectionMap: SelectionMap,
  normalizedMap: Map<string, GroupNormalizationResult>,
): { conflictsWithGroupIds: string[]; hasConflict: boolean } {
  const candidateOccs = normalizedMap.get(candidateGroupId)?.occurrences ?? [];
  if (candidateOccs.length === 0) {
    return { conflictsWithGroupIds: [], hasConflict: false };
  }

  const candidateByDate = new Map<string, ScheduleOccurrence[]>();
  for (const occ of candidateOccs) {
    const list = candidateByDate.get(occ.date);
    if (list) list.push(occ);
    else candidateByDate.set(occ.date, [occ]);
  }

  const conflictsWithGroupIds: string[] = [];

  for (const [subjectCode, selectedGroupId] of Object.entries(selectionMap)) {
    // BR-15: exclude currently selected group of the same subject
    if (subjectCode === candidateSubjectCode) continue;

    const selectedOccs = normalizedMap.get(selectedGroupId)?.occurrences ?? [];
    let groupConflicts = false;
    for (const sOcc of selectedOccs) {
      const sameDayCand = candidateByDate.get(sOcc.date);
      if (!sameDayCand) continue;
      for (const cOcc of sameDayCand) {
        if (doOccurrencesOverlap(sOcc, cOcc)) {
          groupConflicts = true;
          break;
        }
      }
      if (groupConflicts) break;
    }

    if (groupConflicts) {
      conflictsWithGroupIds.push(selectedGroupId);
    }
  }

  return {
    conflictsWithGroupIds,
    hasConflict: conflictsWithGroupIds.length > 0,
  };
}
