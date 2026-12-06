export type RecurrenceType = 'ONCE' | 'WEEKLY';

export type ScheduleType = 'UNSPECIFIED' | 'THEORY' | 'PRACTICE' | 'LAB' | 'EXAM';

export interface PeriodDefinition {
  period: number;
  startMinute: number;
  endMinute: number;
}

export interface PeriodProfile {
  id: string;
  name: string;
  periods: PeriodDefinition[];
  updatedAt: string;
}

export interface DatasetMetadata {
  id: string;
  name: string;
  semesterCode: string;
  timezone: string;
  startDate: string;
  endDate: string;
  dateRangeSource?: string;
  sourceFile?: string;
}

export interface StoredDatasetMetadata extends DatasetMetadata {
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  code: string;
  name: string;
  credits: number;
}

export interface ScheduleRule {
  id: string;
  weekday: number;
  periodStart: number;
  periodEnd: number;
  teacher: string | null;
  startDate: string;
  endDate: string;
  recurrence: RecurrenceType;
  type: ScheduleType;
  sourceRow?: number;
  rawText?: string;
  exceptionDates?: string[];
}

export interface CourseGroup {
  id: string;
  subjectCode: string;
  group: string;
  subgroup: string | null;
  className: string | null;
  sourceG: unknown;
  sourceH: unknown;
  roomText: string | null;
  locationText: string | null;
  sourceRow?: number;
  scheduleRules: ScheduleRule[];
}

export interface DatasetFile {
  schemaVersion: number;
  dataset: DatasetMetadata;
  periodDefinitions: PeriodDefinition[] | null;
  subjects: Subject[];
  groups: CourseGroup[];
}

export interface DatasetBundle {
  dataset: StoredDatasetMetadata;
  subjects: Subject[];
  groups: CourseGroup[];
}
