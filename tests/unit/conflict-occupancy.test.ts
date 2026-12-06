import { describe, expect, it } from 'vitest';
import {
  detectConflicts,
  evaluateCandidateGroupConflict,
} from '../../src/domain/engines/conflict.engine';
import { computeOccupancySegments } from '../../src/domain/engines/occupancy.engine';
import { OccurrenceCache } from '../../src/domain/engines/recurrence.engine';
import type { ScheduleOccurrence } from '../../src/domain/models';
import { MOCK_TEST_PERIOD_PROFILE } from '../fixtures/mockPeriodProfile';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';

function makeOcc(
  id: string,
  groupId: string,
  subjectCode: string,
  date: string,
  startMinute: number,
  endMinute: number,
): ScheduleOccurrence {
  return {
    id,
    groupId,
    subjectCode,
    ruleId: 'r',
    date,
    weekday: 1,
    periodStart: 1,
    periodEnd: 2,
    startMinute,
    endMinute,
    teacher: null,
    roomText: null,
    locationText: null,
    type: 'THEORY',
  };
}

describe('Occupancy & Conflict Detection Engines', () => {
  it('splits partial overlaps into green/red/green segments (07:30-09:30 & 09:00-11:00)', () => {
    const a = makeOcc('o1', 'G1', 'S1', '2027-01-11', 450, 570); // 07:30 - 09:30
    const b = makeOcc('o2', 'G2', 'S2', '2027-01-11', 540, 660); // 09:00 - 11:00

    const summary = detectConflicts([a, b]);
    expect(summary.conflictCount).toBe(1);
    expect(summary.totalConflictMinutes).toBe(30);
    expect(summary.segments).toEqual([
      expect.objectContaining({ startMinute: 450, endMinute: 540, occupancyCount: 1 }),
      expect.objectContaining({ startMinute: 540, endMinute: 570, occupancyCount: 2 }),
      expect.objectContaining({ startMinute: 570, endMinute: 660, occupancyCount: 1 }),
    ]);
  });

  it('does NOT treat touching intervals [420, 470) and [470, 520) as conflict', () => {
    const a = makeOcc('o1', 'G1', 'S1', '2027-01-11', 420, 470);
    const b = makeOcc('o2', 'G2', 'S2', '2027-01-11', 470, 520);

    const summary = detectConflicts([a, b]);
    expect(summary.conflictCount).toBe(0);
    expect(summary.totalConflictMinutes).toBe(0);
    expect(computeOccupancySegments([a, b]).every((s) => s.occupancyCount === 1)).toBe(true);
  });

  it('does NOT treat same-time different-date occurrences as conflict (BR-11)', () => {
    const a = makeOcc('o1', 'G1', 'S1', '2027-01-11', 450, 570);
    const b = makeOcc('o2', 'G2', 'S2', '2027-01-12', 450, 570);

    const summary = detectConflicts([a, b]);
    expect(summary.conflictCount).toBe(0);
  });

  it('excludes currently selected group of same subject during compatibility check (BR-15)', () => {
    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(
      SMALL_SCHEDULE_FIXTURE.dataset.id,
      SMALL_SCHEDULE_FIXTURE.groups,
      MOCK_TEST_PERIOD_PROFILE,
    );

    // SUBJ_A:1:- (Mon p1-2) and SUBJ_B:2:- (Mon p3-4) are selected
    const selectionMap = {
      SUBJ_A: 'SUBJ_A:1:-',
      SUBJ_B: 'SUBJ_B:2:-',
    };

    // Evaluating SUBJ_B:1:- (Mon p2-3): conflicts with SUBJ_A:1:- (Mon p1-2)
    const evalB1 = evaluateCandidateGroupConflict('SUBJ_B:1:-', 'SUBJ_B', selectionMap, normMap);
    expect(evalB1.hasConflict).toBe(true);
    expect(evalB1.conflictsWithGroupIds).toEqual(['SUBJ_A:1:-']);

    // If only SUBJ_B:1:- was selected, evaluating SUBJ_B:2:- must ignore SUBJ_B:1:- (BR-15)
    const evalB2 = evaluateCandidateGroupConflict(
      'SUBJ_B:2:-',
      'SUBJ_B',
      { SUBJ_B: 'SUBJ_B:1:-' },
      normMap,
    );
    expect(evalB2.hasConflict).toBe(false);
  });
});
