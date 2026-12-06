export interface TimeWindow {
  weekday: number | null;
  startMinute: number;
  endMinute: number;
}

export interface HardConstraints {
  requiredSubjectCodes: string[];
  lockedGroupIds: string[];
  forbiddenWeekdays: number[];
  forbiddenTimeWindows: TimeWindow[];
  forbiddenTeachers?: string[];
  allowPartialCredits?: boolean;
}

export interface RankingWeights {
  attendanceDays: number;
  idleMinutes: number;
  weekendDays: number;
  earlyStudy: number;
  lateStudy: number;
  preferredTeacher: number;
  campusTransitions: number;
}

export interface RankingPreferences {
  weights: RankingWeights;
  preferredTeachers: string[];
  forbiddenTeachers?: string[];
  earlyThresholdMinute: number;
  lateThresholdMinute: number;
}

export type CriterionKey = keyof RankingWeights;

export interface RankingCriterionResult {
  key: CriterionKey;
  label: string;
  weight: number;
  score: number | null;
  available: boolean;
  unavailableReason?: string;
  rawMetricValue: number | null;
  rawMetricUnit: string;
}

export interface CandidatePlan {
  rank: number;
  groupIds: string[];
  selectionMap: Record<string, string>;
  finalScore: number;
  criteria: RankingCriterionResult[];
  subjectCount: number;
  totalCredits: number;
  attendanceDays: number;
  totalStudyMinutes: number;
  totalIdleMinutes: number;
  weekendAttendanceDays: number;
  earlyStudyMinutes: number;
  lateStudyMinutes: number;
}

export type AutoScheduleSearchStatus =
  | 'COMPLETED_EXHAUSTIVE'
  | 'CANCELLED'
  | 'LIMIT_REACHED'
  | 'NO_SOLUTION';

export interface NoSolutionDiagnosis {
  summary: string;
  verifiedCauses: string[];
  suggestions: string[];
}

export interface AutoScheduleStats {
  exploredNodes: number;
  prunedBranches: number;
  validSolutionsFound: number;
  elapsedMs: number;
}

export interface AutoScheduleResult {
  runId: string;
  status: AutoScheduleSearchStatus;
  candidates: CandidatePlan[];
  stats: AutoScheduleStats;
  diagnosis?: NoSolutionDiagnosis;
}

export interface AutoScheduleProgress {
  runId: string;
  exploredNodes: number;
  prunedBranches: number;
  validSolutionsFound: number;
  elapsedMs: number;
}
