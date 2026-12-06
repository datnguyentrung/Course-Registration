import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addDays,
  getIsoWeekday,
  getSemesterWeeks,
} from '../../src/domain/engines/date.utils';
import {
  buildPeriodMap,
  getRequiredPeriods,
  resolvePeriodRange,
  validatePeriodProfile,
} from '../../src/domain/engines/period.engine';
import {
  expandRuleToDates,
  normalizeGroupOccurrences,
  OccurrenceCache,
} from '../../src/domain/engines/recurrence.engine';
import type { DatasetFile, ScheduleRule } from '../../src/domain/models';
import { MOCK_TEST_PERIOD_PROFILE } from '../fixtures/mockPeriodProfile';

describe('Date, Period & Recurrence Normalization Engines', () => {
  it('expands Thursday 14/01/2027 - 28/01/2027 WEEKLY rule to exact 3 dates without TZ shift', () => {
    const rule: ScheduleRule = {
      id: 'r1',
      weekday: 4, // Thursday
      periodStart: 1,
      periodEnd: 2,
      teacher: 'GV. A',
      startDate: '2027-01-14',
      endDate: '2027-01-28',
      recurrence: 'WEEKLY',
      type: 'UNSPECIFIED',
    };
    const dates = expandRuleToDates(rule);
    expect(dates).toEqual(['2027-01-14', '2027-01-21', '2027-01-28']);
    expect(getIsoWeekday('2027-01-14')).toBe(4);
    expect(addDays('2027-01-28', 7)).toBe('2027-02-04');
  });

  it('handles ONCE recurrence and exceptionDates', () => {
    const onceRule: ScheduleRule = {
      id: 'r-once',
      weekday: 6,
      periodStart: 2,
      periodEnd: 5,
      teacher: null,
      startDate: '2027-03-06',
      endDate: '2027-03-06',
      recurrence: 'ONCE',
      type: 'PRACTICE',
    };
    expect(expandRuleToDates(onceRule)).toEqual(['2027-03-06']);

    const weeklyWithEx: ScheduleRule = {
      id: 'r-ex',
      weekday: 4,
      periodStart: 1,
      periodEnd: 2,
      teacher: null,
      startDate: '2027-01-14',
      endDate: '2027-01-28',
      recurrence: 'WEEKLY',
      type: 'THEORY',
      exceptionDates: ['2027-01-21'],
    };
    expect(expandRuleToDates(weeklyWithEx)).toEqual(['2027-01-14', '2027-01-28']);
  });

  it('builds semester weeks starting Monday through Sunday', () => {
    const weeks = getSemesterWeeks('2027-01-11', '2027-01-24');
    expect(weeks).toHaveLength(2);
    expect(weeks[0]?.startDate).toBe('2027-01-11');
    expect(weeks[0]?.endDate).toBe('2027-01-17');
    expect(weeks[1]?.startDate).toBe('2027-01-18');
    expect(weeks[1]?.endDate).toBe('2027-01-24');
  });

  it('detects incomplete period profiles against real ptit-20262 dataset', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve('references/ptit-20262.dataset.json'), 'utf8'),
    ) as DatasetFile;

    const required = getRequiredPeriods(raw.groups);
    expect(required).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);

    const incomplete = validatePeriodProfile(
      MOCK_TEST_PERIOD_PROFILE.periods.slice(0, 5),
      required,
    );
    expect(incomplete.valid).toBe(false);
    expect(incomplete.missingPeriods).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14]);

    const complete = validatePeriodProfile(MOCK_TEST_PERIOD_PROFILE.periods, required);
    expect(complete.valid).toBe(true);
  });

  it('resolves period ranges and caches normalized occurrences for real dataset', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve('references/ptit-20262.dataset.json'), 'utf8'),
    ) as DatasetFile;

    const periodMap = buildPeriodMap(MOCK_TEST_PERIOD_PROFILE);
    const res = resolvePeriodRange(1, 2, periodMap);
    expect(res).toEqual({
      valid: true,
      startMinute: 420,
      endMinute: 530,
      missingPeriods: [],
    });

    const group0 = raw.groups[0];
    const norm0 = normalizeGroupOccurrences(group0, periodMap, {
      startDate: raw.dataset.startDate,
      endDate: raw.dataset.endDate,
    });
    expect(norm0.missingPeriods).toHaveLength(0);
    expect(norm0.occurrences.length).toBeGreaterThan(0);

    const cache = new OccurrenceCache();
    const map1 = cache.getNormalizedMap(raw.dataset.id, raw.groups, MOCK_TEST_PERIOD_PROFILE);
    const map2 = cache.getNormalizedMap(raw.dataset.id, raw.groups, MOCK_TEST_PERIOD_PROFILE);
    expect(map1).toBe(map2); // cache hit
  });
});
