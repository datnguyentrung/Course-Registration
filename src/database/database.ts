import Dexie, { type Table } from 'dexie';
import type {
  CourseGroup,
  PeriodProfile,
  RankingPreferences,
  SchedulePlan,
  ScheduleRule,
  StoredDatasetMetadata,
  Subject,
} from '../domain/models';

export interface StoredSubject extends Subject {
  datasetId: string;
}

export interface StoredCourseGroup extends Omit<CourseGroup, 'scheduleRules'> {
  datasetId: string;
}

export interface StoredScheduleRule extends ScheduleRule {
  datasetId: string;
  groupId: string;
}

export interface StoredPreference {
  datasetId: string;
  rankingPreferences: RankingPreferences;
  updatedAt: string;
}

export interface AppSettingRecord {
  key: string;
  value: unknown;
}

export class CoursePlannerDatabase extends Dexie {
  datasets!: Table<StoredDatasetMetadata, string>;
  subjects!: Table<StoredSubject, [string, string]>;
  courseGroups!: Table<StoredCourseGroup, [string, string]>;
  scheduleRules!: Table<StoredScheduleRule, [string, string]>;
  periodProfiles!: Table<PeriodProfile, string>;
  schedulePlans!: Table<SchedulePlan, string>;
  preferences!: Table<StoredPreference, string>;
  appSettings!: Table<AppSettingRecord, string>;

  constructor(name = 'course-schedule-planner-db') {
    super(name);
    this.version(1).stores({
      datasets: 'id, semesterCode, updatedAt',
      subjects: '[datasetId+code], datasetId',
      courseGroups: '[datasetId+id], datasetId, [datasetId+subjectCode]',
      scheduleRules: '[datasetId+id], datasetId, [datasetId+groupId]',
      periodProfiles: 'id',
      schedulePlans: 'id, datasetId, updatedAt',
      preferences: 'datasetId',
      appSettings: 'key',
    });
  }
}

export const db = new CoursePlannerDatabase();

export function mapDatabaseError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === 'QuotaExceededError') {
      return 'Bộ nhớ trình duyệt (IndexedDB) đã đầy. Vui lòng xóa bớt Dataset hoặc phương án cũ.';
    }
    if (err.name === 'DatabaseClosedError' || err.name === 'OpenFailedError') {
      return 'Không thể mở cơ sở dữ liệu IndexedDB. Trình duyệt có thể đang ở chế độ riêng tư hoặc bị chặn lưu trữ.';
    }
    if (err.name === 'UpgradeError' || err.name === 'VersionError') {
      return `Lỗi nâng cấp phiên bản cơ sở dữ liệu: ${err.message}`;
    }
    return err.message;
  }
  return 'Đã xảy ra lỗi không xác định khi truy cập cơ sở dữ liệu cục bộ.';
}
