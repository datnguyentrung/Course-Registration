import type {
  CourseGroup,
  PeriodDefinition,
  PeriodProfile,
  ScheduleOccurrence,
  ScheduleRule,
} from '../models';
import { addDays, compareIsoDates, getIsoWeekday, isValidIsoDate } from './date.utils';
import {
  buildPeriodMap,
  getPeriodProfileSignature,
  resolvePeriodRange,
} from './period.engine';

export interface DatasetDateRange {
  startDate: string;
  endDate: string;
}

export function expandRuleToDates(
  rule: ScheduleRule,
  datasetRange?: DatasetDateRange,
): string[] {
  if (!isValidIsoDate(rule.startDate) || !isValidIsoDate(rule.endDate)) {
    return [];
  }
  if (compareIsoDates(rule.startDate, rule.endDate) > 0) {
    return [];
  }

  const exceptions = new Set(rule.exceptionDates ?? []);
  const dates: string[] = [];

  if (rule.recurrence === 'ONCE') {
    const date = rule.startDate;
    const withinRange =
      !datasetRange ||
      (compareIsoDates(date, datasetRange.startDate) >= 0 &&
        compareIsoDates(date, datasetRange.endDate) <= 0);
    if (withinRange && !exceptions.has(date)) {
      dates.push(date);
    }
    return dates;
  }

  // WEEKLY recurrence (inclusive range)
  const effectiveStart =
    datasetRange && compareIsoDates(datasetRange.startDate, rule.startDate) > 0
      ? datasetRange.startDate
      : rule.startDate;
  const effectiveEnd =
    datasetRange && compareIsoDates(datasetRange.endDate, rule.endDate) < 0
      ? datasetRange.endDate
      : rule.endDate;

  if (compareIsoDates(effectiveStart, effectiveEnd) > 0) {
    return [];
  }

  const startWeekday = getIsoWeekday(effectiveStart);
  const delta = (rule.weekday - startWeekday + 7) % 7;
  let cursor = addDays(effectiveStart, delta);

  while (compareIsoDates(cursor, effectiveEnd) <= 0) {
    if (!exceptions.has(cursor)) {
      dates.push(cursor);
    }
    cursor = addDays(cursor, 7);
  }

  return dates;
}

export interface GroupNormalizationResult {
  occurrences: ScheduleOccurrence[];
  missingPeriods: number[];
  hasInternalSelfConflict: boolean;
}

export function normalizeGroupOccurrences(
  group: CourseGroup,
  periodMap: Map<number, PeriodDefinition>,
  datasetRange?: DatasetDateRange,
): GroupNormalizationResult {
  const occurrences: ScheduleOccurrence[] = [];
  const seenKeys = new Set<string>();
  const missingPeriodSet = new Set<number>();

  for (const rule of group.scheduleRules) {
    const resolution = resolvePeriodRange(rule.periodStart, rule.periodEnd, periodMap);
    if (!resolution.valid) {
      for (const mp of resolution.missingPeriods) {
        missingPeriodSet.add(mp);
      }
      continue;
    }

    const dates = expandRuleToDates(rule, datasetRange);
    for (const date of dates) {
      const dedupKey = `${date}|${resolution.startMinute}|${resolution.endMinute}|${rule.type}|${rule.teacher ?? ''}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      occurrences.push({
        id: `${group.id}::${rule.id}::${date}`,
        groupId: group.id,
        subjectCode: group.subjectCode,
        ruleId: rule.id,
        date,
        weekday: getIsoWeekday(date),
        periodStart: rule.periodStart,
        periodEnd: rule.periodEnd,
        startMinute: resolution.startMinute,
        endMinute: resolution.endMinute,
        teacher: rule.teacher,
        roomText: group.roomText,
        locationText: group.locationText,
        type: rule.type,
      });
    }
  }

  // Detect internal self-conflicts within this group
  let hasInternalSelfConflict = false;
  const byDate = new Map<string, ScheduleOccurrence[]>();
  for (const occ of occurrences) {
    const list = byDate.get(occ.date);
    if (list) list.push(occ);
    else byDate.set(occ.date, [occ]);
  }
  for (const dayOccs of byDate.values()) {
    if (dayOccs.length < 2) continue;
    dayOccs.sort((a, b) => a.startMinute - b.startMinute);
    for (let i = 1; i < dayOccs.length; i++) {
      if (dayOccs[i].startMinute < dayOccs[i - 1].endMinute) {
        hasInternalSelfConflict = true;
        break;
      }
    }
    if (hasInternalSelfConflict) break;
  }

  return {
    occurrences,
    missingPeriods: Array.from(missingPeriodSet).sort((a, b) => a - b),
    hasInternalSelfConflict,
  };
}

export class OccurrenceCache {
  private cacheKey = '';
  private groupMap = new Map<string, GroupNormalizationResult>();

  public getNormalizedMap(
    datasetId: string,
    groups: readonly CourseGroup[],
    profile: PeriodProfile | null,
    datasetRange?: DatasetDateRange,
  ): Map<string, GroupNormalizationResult> {
    const rangeKey = datasetRange ? `${datasetRange.startDate}..${datasetRange.endDate}` : 'all';
    const nextKey = `${datasetId}|${getPeriodProfileSignature(profile)}|${rangeKey}|${groups.length}`;
    if (nextKey === this.cacheKey) {
      return this.groupMap;
    }

    const periodMap = buildPeriodMap(profile);
    const nextMap = new Map<string, GroupNormalizationResult>();
    for (const g of groups) {
      nextMap.set(g.id, normalizeGroupOccurrences(g, periodMap, datasetRange));
    }

    this.cacheKey = nextKey;
    this.groupMap = nextMap;
    return nextMap;
  }

  public clear(): void {
    this.cacheKey = '';
    this.groupMap.clear();
  }
}
