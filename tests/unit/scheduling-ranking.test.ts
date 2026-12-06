import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RANKING_PREFERENCES } from '../../src/domain/constants/schedule.constants';
import { detectConflicts } from '../../src/domain/engines/conflict.engine';
import { evaluateRanking } from '../../src/domain/engines/ranking.engine';
import { OccurrenceCache } from '../../src/domain/engines/recurrence.engine';
import { solveAutoSchedule } from '../../src/domain/engines/scheduling.engine';
import type { CourseGroup, DatasetFile, ScheduleOccurrence } from '../../src/domain/models';
import { MOCK_TEST_PERIOD_PROFILE } from '../fixtures/mockPeriodProfile';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';

describe('Automatic Scheduling & Ranking Engines', () => {
  it('matches a naive brute-force oracle 100% on SMALL_SCHEDULE_FIXTURE', () => {
    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(
      SMALL_SCHEDULE_FIXTURE.dataset.id,
      SMALL_SCHEDULE_FIXTURE.groups,
      MOCK_TEST_PERIOD_PROFILE,
    );

    const bySubj = new Map<string, CourseGroup[]>();
    for (const s of SMALL_SCHEDULE_FIXTURE.subjects) {
      bySubj.set(
        s.code,
        SMALL_SCHEDULE_FIXTURE.groups.filter((g) => g.subjectCode === s.code),
      );
    }

    // Brute-force enumerate all 2 x 2 x 2 = 8 combinations
    const oracleValid: string[][] = [];
    for (const gA of bySubj.get('SUBJ_A')!) {
      for (const gB of bySubj.get('SUBJ_B')!) {
        for (const gC of bySubj.get('SUBJ_C')!) {
          const occs: ScheduleOccurrence[] = [
            ...(normMap.get(gA.id)?.occurrences ?? []),
            ...(normMap.get(gB.id)?.occurrences ?? []),
            ...(normMap.get(gC.id)?.occurrences ?? []),
          ];
          if (detectConflicts(occs).conflictCount === 0) {
            oracleValid.push([gA.id, gB.id, gC.id].sort());
          }
        }
      }
    }

    const res = solveAutoSchedule({
      runId: 'oracle-test',
      subjects: SMALL_SCHEDULE_FIXTURE.subjects,
      groups: SMALL_SCHEDULE_FIXTURE.groups,
      normalizedMap: normMap,
      constraints: {
        requiredSubjectCodes: ['SUBJ_A', 'SUBJ_B', 'SUBJ_C'],
        lockedGroupIds: [],
        forbiddenWeekdays: [],
        forbiddenTimeWindows: [],
      },
      preferences: DEFAULT_RANKING_PREFERENCES,
      topK: 50,
    });

    expect(res.status).toBe('COMPLETED_EXHAUSTIVE');
    expect(res.stats.validSolutionsFound).toBe(oracleValid.length);
    expect(res.candidates).toHaveLength(oracleValid.length);
  });

  it('respects locked groups and forbidden weekdays', () => {
    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(
      SMALL_SCHEDULE_FIXTURE.dataset.id,
      SMALL_SCHEDULE_FIXTURE.groups,
      MOCK_TEST_PERIOD_PROFILE,
    );

    const res = solveAutoSchedule({
      runId: 'locked-test',
      subjects: SMALL_SCHEDULE_FIXTURE.subjects,
      groups: SMALL_SCHEDULE_FIXTURE.groups,
      normalizedMap: normMap,
      constraints: {
        requiredSubjectCodes: ['SUBJ_A', 'SUBJ_B', 'SUBJ_C'],
        lockedGroupIds: ['SUBJ_A:1:-'],
        forbiddenWeekdays: [6], // blocks SUBJ_C:1:-
        forbiddenTimeWindows: [],
      },
      preferences: DEFAULT_RANKING_PREFERENCES,
      topK: 20,
    });

    expect(res.status).toBe('COMPLETED_EXHAUSTIVE');
    expect(res.candidates.length).toBeGreaterThan(0);
    for (const c of res.candidates) {
      expect(c.groupIds).toContain('SUBJ_A:1:-');
      expect(c.groupIds).not.toContain('SUBJ_C:1:-');
    }
  });

  it('returns NO_SOLUTION with verified diagnosis when impossible', () => {
    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(
      SMALL_SCHEDULE_FIXTURE.dataset.id,
      SMALL_SCHEDULE_FIXTURE.groups,
      MOCK_TEST_PERIOD_PROFILE,
    );

    const res = solveAutoSchedule({
      runId: 'no-sol-test',
      subjects: SMALL_SCHEDULE_FIXTURE.subjects,
      groups: SMALL_SCHEDULE_FIXTURE.groups,
      normalizedMap: normMap,
      constraints: {
        requiredSubjectCodes: ['SUBJ_A', 'SUBJ_B'],
        lockedGroupIds: ['SUBJ_A:1:-', 'SUBJ_B:1:-'], // known conflict
        forbiddenWeekdays: [],
        forbiddenTimeWindows: [],
      },
      preferences: DEFAULT_RANKING_PREFERENCES,
    });

    expect(res.status).toBe('NO_SOLUTION');
    expect(res.candidates).toHaveLength(0);
    expect(res.diagnosis?.verifiedCauses.length).toBeGreaterThan(0);
  });

  it('handles zero weights without NaN/Infinity and marks unavailable criteria properly', () => {
    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(
      SMALL_SCHEDULE_FIXTURE.dataset.id,
      SMALL_SCHEDULE_FIXTURE.groups,
      MOCK_TEST_PERIOD_PROFILE,
    );
    const groupsById = new Map(SMALL_SCHEDULE_FIXTURE.groups.map((g) => [g.id, g]));
    const subjectsByCode = new Map(SMALL_SCHEDULE_FIXTURE.subjects.map((s) => [s.code, s]));

    const evaluated = evaluateRanking(
      ['SUBJ_A:1:-'],
      groupsById,
      subjectsByCode,
      normMap.get('SUBJ_A:1:-')!.occurrences,
      {
        ...DEFAULT_RANKING_PREFERENCES,
        weights: {
          attendanceDays: 0,
          idleMinutes: 0,
          weekendDays: 0,
          earlyStudy: 0,
          lateStudy: 0,
          preferredTeacher: 0,
          campusTransitions: 0,
        },
      },
    );

    expect(Number.isFinite(evaluated.finalScore)).toBe(true);
    expect(evaluated.finalScore).toBe(0);
    const campusCrit = evaluated.criteria.find((c) => c.key === 'campusTransitions');
    expect(campusCrit?.available).toBe(false);
    expect(campusCrit?.score).toBeNull();
  });

  it('solves real ptit-20262.dataset.json deterministically under 1 second with mock period profile', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve('references/ptit-20262.dataset.json'), 'utf8'),
    ) as DatasetFile;

    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(raw.dataset.id, raw.groups, MOCK_TEST_PERIOD_PROFILE, {
      startDate: raw.dataset.startDate,
      endDate: raw.dataset.endDate,
    });

    const input = {
      runId: 'real-ptit-run',
      subjects: raw.subjects,
      groups: raw.groups,
      normalizedMap: normMap,
      constraints: {
        requiredSubjectCodes: raw.subjects.map((s) => s.code),
        lockedGroupIds: [],
        forbiddenWeekdays: [],
        forbiddenTimeWindows: [],
      },
      preferences: DEFAULT_RANKING_PREFERENCES,
      topK: 20,
    };

    const res1 = solveAutoSchedule(input);
    const res2 = solveAutoSchedule(input);

    expect(res1.status).toBe('COMPLETED_EXHAUSTIVE');
    expect(res1.candidates.length).toBeGreaterThan(0);
    expect(res1.stats.elapsedMs).toBeLessThan(1000);
    expect(res1.candidates.map((c) => c.groupIds)).toEqual(
      res2.candidates.map((c) => c.groupIds),
    );
  });

  it('excludes groups taught by forbiddenTeachers (partial & accent-insensitive match)', () => {
    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(
      SMALL_SCHEDULE_FIXTURE.dataset.id,
      SMALL_SCHEDULE_FIXTURE.groups,
      MOCK_TEST_PERIOD_PROFILE,
    );

    // SUBJ_A:1:- is taught by "GV. An", SUBJ_A:2:- by "GV. Bình"
    const res = solveAutoSchedule({
      runId: 'forbidden-teacher-test',
      subjects: SMALL_SCHEDULE_FIXTURE.subjects,
      groups: SMALL_SCHEDULE_FIXTURE.groups,
      normalizedMap: normMap,
      constraints: {
        requiredSubjectCodes: ['SUBJ_A', 'SUBJ_B', 'SUBJ_C'],
        lockedGroupIds: [],
        forbiddenWeekdays: [],
        forbiddenTimeWindows: [],
        forbiddenTeachers: ['binh'], // matches "GV. Bình" -> excludes SUBJ_A:2:-
      },
      preferences: DEFAULT_RANKING_PREFERENCES,
      topK: 20,
    });

    expect(res.status).toBe('COMPLETED_EXHAUSTIVE');
    expect(res.candidates.length).toBeGreaterThan(0);
    for (const c of res.candidates) {
      expect(c.groupIds).not.toContain('SUBJ_A:2:-');
    }
  });

  it('excludes all N.M.Hùng and Đ.N.Hùng groups on real ptit-20262 dataset when user enters "thầy HÙng"', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve('references/ptit-20262.dataset.json'), 'utf8'),
    ) as DatasetFile;

    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(raw.dataset.id, raw.groups, MOCK_TEST_PERIOD_PROFILE, {
      startDate: raw.dataset.startDate,
      endDate: raw.dataset.endDate,
    });

    const res = solveAutoSchedule({
      runId: 'real-ptit-no-hung',
      subjects: raw.subjects,
      groups: raw.groups,
      normalizedMap: normMap,
      constraints: {
        requiredSubjectCodes: raw.subjects.map((s) => s.code),
        lockedGroupIds: [],
        forbiddenWeekdays: [],
        forbiddenTimeWindows: [],
        forbiddenTeachers: ['thầy HÙng'],
      },
      preferences: DEFAULT_RANKING_PREFERENCES,
      topK: 50,
    });

    expect(res.status).toBe('COMPLETED_EXHAUSTIVE');
    expect(res.candidates.length).toBeGreaterThan(0);

    const hungGroupIds = new Set([
      'INT1427:1:-',
      'INT1427:2:-',
      'INT1448:1:-',
      'INT1448:2:-',
      'INT1448:3:-',
      'INT1448:4:-',
    ]);
    for (const c of res.candidates) {
      for (const gid of c.groupIds) {
        expect(hungGroupIds.has(gid)).toBe(false);
      }
    }
  });
});
