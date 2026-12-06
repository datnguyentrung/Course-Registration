export type SelectionMap = Record<string, string>;

export interface SchedulePlan {
  id: string;
  datasetId: string;
  name: string;
  selectedGroupIds: string[];
  lockedGroupIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PlanStatistics {
  selectedSubjectCount: number;
  totalCredits: number;
  attendanceDays: number;
  totalStudyMinutes: number;
  totalIdleMinutes: number;
  weekendAttendanceDays: number;
  earlySessions: number;
  lateSessions: number;
  conflictCount: number;
  totalConflictMinutes: number;
}
