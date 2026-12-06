import type {
  AutoScheduleProgress,
  AutoScheduleResult,
  CourseGroup,
  HardConstraints,
  PeriodProfile,
  RankingPreferences,
  Subject,
} from '../domain/models';
import type { DatasetDateRange } from '../domain/engines/recurrence.engine';

export interface WorkerStartPayload {
  runId: string;
  subjects: Subject[];
  groups: CourseGroup[];
  periodProfile: PeriodProfile;
  datasetRange: DatasetDateRange;
  constraints: HardConstraints;
  preferences: RankingPreferences;
  topK: number;
  maxNodes?: number;
}

export type AutoScheduleWorkerRequest =
  | { type: 'START'; payload: WorkerStartPayload }
  | { type: 'CANCEL'; runId: string };

export type AutoScheduleWorkerResponse =
  | { type: 'PROGRESS'; payload: AutoScheduleProgress }
  | { type: 'RESULT'; payload: AutoScheduleResult }
  | { type: 'ERROR'; runId: string; message: string };
