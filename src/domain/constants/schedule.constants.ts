import type { RankingPreferences, RankingWeights } from '../models';

export const CALENDAR_START_HOUR = 7;
export const CALENDAR_END_HOUR = 23;
export const CALENDAR_START_MINUTE = CALENDAR_START_HOUR * 60; // 420 (07:00)
export const CALENDAR_END_MINUTE = CALENDAR_END_HOUR * 60; // 1380 (23:00)
export const CALENDAR_TOTAL_MINUTES = CALENDAR_END_MINUTE - CALENDAR_START_MINUTE; // 960

export const DEFAULT_TIME_SEPARATOR_HOURS = [12, 13, 18];

export const ISO_WEEKDAYS: readonly { value: number; shortLabel: string; fullLabel: string }[] = [
  { value: 1, shortLabel: '2', fullLabel: 'Thứ 2' },
  { value: 2, shortLabel: '3', fullLabel: 'Thứ 3' },
  { value: 3, shortLabel: '4', fullLabel: 'Thứ 4' },
  { value: 4, shortLabel: '5', fullLabel: 'Thứ 5' },
  { value: 5, shortLabel: '6', fullLabel: 'Thứ 6' },
  { value: 6, shortLabel: '7', fullLabel: 'Thứ 7' },
  { value: 7, shortLabel: '8', fullLabel: 'Chủ nhật' },
];

export const DEFAULT_RANKING_WEIGHTS: RankingWeights = {
  attendanceDays: 30,
  idleMinutes: 25,
  weekendDays: 15,
  earlyStudy: 10,
  lateStudy: 10,
  preferredTeacher: 5,
  campusTransitions: 5,
};

export const DEFAULT_RANKING_PREFERENCES: RankingPreferences = {
  weights: { ...DEFAULT_RANKING_WEIGHTS },
  preferredTeachers: [],
  earlyThresholdMinute: 8 * 60, // 08:00
  lateThresholdMinute: 18 * 60, // 18:00
};
