import type { ScheduleType } from './dataset.model';

export interface ScheduleOccurrence {
  id: string;
  groupId: string;
  subjectCode: string;
  ruleId: string;
  date: string;
  weekday: number;
  periodStart: number;
  periodEnd: number;
  startMinute: number;
  endMinute: number;
  teacher: string | null;
  roomText: string | null;
  locationText: string | null;
  type: ScheduleType;
}

export interface OccupancySegment {
  date: string;
  startMinute: number;
  endMinute: number;
  occurrenceIds: string[];
  groupIds: string[];
  subjectCodes: string[];
  occupancyCount: number;
}

export interface ConflictPair {
  date: string;
  startMinute: number;
  endMinute: number;
  occurrenceA: ScheduleOccurrence;
  occurrenceB: ScheduleOccurrence;
}

export interface ConflictSummaryData {
  segments: OccupancySegment[];
  conflictSegments: OccupancySegment[];
  conflictPairs: ConflictPair[];
  totalConflictMinutes: number;
  conflictCount: number;
  conflictingGroupIds: Set<string>;
}
