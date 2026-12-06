import { DEFAULT_RANKING_PREFERENCES } from '../constants/schedule.constants';
import type {
  CandidatePlan,
  CourseGroup,
  RankingCriterionResult,
  RankingPreferences,
  ScheduleOccurrence,
  Subject,
} from '../models';
import { matchesTeacherTerm } from './text.utils';

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value * 100) / 100));
}

export interface ComputedScheduleMetrics {
  attendanceDays: number;
  totalStudyMinutes: number;
  totalIdleMinutes: number;
  weekendAttendanceDays: number;
  earlyStudyMinutes: number;
  lateStudyMinutes: number;
  earlySessions: number;
  lateSessions: number;
  preferredTeacherRatio: number | null;
  hasTeacherData: boolean;
  campusTransitionsAvailable: boolean;
  campusTransitionCount: number | null;
  campusUnavailableReason?: string;
}

export function computeScheduleMetrics(
  occurrences: readonly ScheduleOccurrence[],
  preferences: RankingPreferences = DEFAULT_RANKING_PREFERENCES,
): ComputedScheduleMetrics {
  const byDate = new Map<string, ScheduleOccurrence[]>();
  let totalStudyMinutes = 0;
  let earlyStudyMinutes = 0;
  let lateStudyMinutes = 0;
  let earlySessions = 0;
  let lateSessions = 0;
  let teacherKnownCount = 0;
  let teacherMatchCount = 0;
  let hasAmbiguousGroupLocation = false;

  const preferredTeacherTerms = preferences.preferredTeachers
    .map((t) => t.trim())
    .filter(Boolean);

  for (const occ of occurrences) {
    const duration = Math.max(0, occ.endMinute - occ.startMinute);
    totalStudyMinutes += duration;

    if (occ.startMinute < preferences.earlyThresholdMinute) {
      earlySessions++;
      earlyStudyMinutes += Math.min(occ.endMinute, preferences.earlyThresholdMinute) - occ.startMinute;
    }
    if (occ.endMinute > preferences.lateThresholdMinute) {
      lateSessions++;
      lateStudyMinutes += occ.endMinute - Math.max(occ.startMinute, preferences.lateThresholdMinute);
    }

    if (occ.teacher && occ.teacher.trim().length > 0) {
      teacherKnownCount++;
      if (preferredTeacherTerms.length > 0 && matchesTeacherTerm(occ.teacher, preferredTeacherTerms)) {
        teacherMatchCount++;
      }
    }

    if (!occ.locationText || occ.locationText.includes(',') || occ.locationText.includes('/')) {
      hasAmbiguousGroupLocation = true;
    }

    const list = byDate.get(occ.date);
    if (list) list.push(occ);
    else byDate.set(occ.date, [occ]);
  }

  let weekendAttendanceDays = 0;
  let totalIdleMinutes = 0;

  for (const dayOccs of byDate.values()) {
    const sorted = [...dayOccs].sort((a, b) => a.startMinute - b.startMinute);
    if (sorted[0] && (sorted[0].weekday === 6 || sorted[0].weekday === 7)) {
      weekendAttendanceDays++;
    }

    let cursorEnd = sorted[0]?.endMinute ?? 0;
    for (let i = 1; i < sorted.length; i++) {
      const occ = sorted[i];
      if (occ.startMinute > cursorEnd) {
        totalIdleMinutes += occ.startMinute - cursorEnd;
      }
      if (occ.endMinute > cursorEnd) {
        cursorEnd = occ.endMinute;
      }
    }
  }

  const hasTeacherData = teacherKnownCount > 0;
  const preferredTeacherRatio =
    preferredTeacherTerms.length > 0 && hasTeacherData
      ? teacherMatchCount / teacherKnownCount
      : null;

  // Group-level locationText cannot reliably determine per-session campus transitions
  // when multiple locations are concatenated (e.g. "Ngọc Trục, Hà Đông") or missing.
  const campusTransitionsAvailable = false;
  void hasAmbiguousGroupLocation;

  return {
    attendanceDays: byDate.size,
    totalStudyMinutes,
    totalIdleMinutes,
    weekendAttendanceDays,
    earlyStudyMinutes,
    lateStudyMinutes,
    earlySessions,
    lateSessions,
    preferredTeacherRatio,
    hasTeacherData,
    campusTransitionsAvailable,
    campusTransitionCount: null,
    campusUnavailableReason:
      'Dữ liệu nguồn chỉ cung cấp địa điểm tổng hợp ở mức nhóm học phần, không đủ dữ liệu cơ sở cho từng buổi học.',
  };
}

export function evaluateRanking(
  groupIds: readonly string[],
  groupsById: Map<string, CourseGroup>,
  subjectsByCode: Map<string, Subject>,
  occurrences: readonly ScheduleOccurrence[],
  preferences: RankingPreferences = DEFAULT_RANKING_PREFERENCES,
): Omit<CandidatePlan, 'rank'> {
  const metrics = computeScheduleMetrics(occurrences, preferences);
  const w = preferences.weights;

  const criteria: RankingCriterionResult[] = [
    {
      key: 'attendanceDays',
      label: 'Ít ngày phải đi học',
      weight: w.attendanceDays,
      score: clampScore(100 * (1 - metrics.attendanceDays / 100)),
      available: true,
      rawMetricValue: metrics.attendanceDays,
      rawMetricUnit: 'ngày',
    },
    {
      key: 'idleMinutes',
      label: 'Ít thời gian chờ giữa các môn',
      weight: w.idleMinutes,
      score: clampScore(100 * (1 - metrics.totalIdleMinutes / 3000)),
      available: true,
      rawMetricValue: metrics.totalIdleMinutes,
      rawMetricUnit: 'phút',
    },
    {
      key: 'weekendDays',
      label: 'Hạn chế học cuối tuần',
      weight: w.weekendDays,
      score: clampScore(100 * (1 - metrics.weekendAttendanceDays / 30)),
      available: true,
      rawMetricValue: metrics.weekendAttendanceDays,
      rawMetricUnit: 'ngày',
    },
    {
      key: 'earlyStudy',
      label: 'Hạn chế học quá sớm',
      weight: w.earlyStudy,
      score: clampScore(100 * (1 - metrics.earlyStudyMinutes / 2000)),
      available: true,
      rawMetricValue: metrics.earlyStudyMinutes,
      rawMetricUnit: 'phút',
    },
    {
      key: 'lateStudy',
      label: 'Hạn chế học buổi tối',
      weight: w.lateStudy,
      score: clampScore(100 * (1 - metrics.lateStudyMinutes / 2000)),
      available: true,
      rawMetricValue: metrics.lateStudyMinutes,
      rawMetricUnit: 'phút',
    },
    {
      key: 'preferredTeacher',
      label: 'Giảng viên ưu tiên',
      weight: w.preferredTeacher,
      score:
        metrics.preferredTeacherRatio !== null
          ? clampScore(metrics.preferredTeacherRatio * 100)
          : null,
      available: metrics.preferredTeacherRatio !== null,
      unavailableReason:
        preferences.preferredTeachers.length === 0
          ? 'Chưa thiết lập danh sách giảng viên ưu tiên.'
          : !metrics.hasTeacherData
            ? 'Dataset không có thông tin giảng viên.'
            : undefined,
      rawMetricValue:
        metrics.preferredTeacherRatio !== null
          ? Math.round(metrics.preferredTeacherRatio * 100)
          : null,
      rawMetricUnit: '%',
    },
    {
      key: 'campusTransitions',
      label: 'Hạn chế đổi cơ sở',
      weight: w.campusTransitions,
      score: null,
      available: false,
      unavailableReason: metrics.campusUnavailableReason,
      rawMetricValue: null,
      rawMetricUnit: 'lần',
    },
  ];

  let activeWeightSum = 0;
  let weightedSum = 0;
  for (const c of criteria) {
    if (c.available && c.score !== null && c.weight > 0) {
      activeWeightSum += c.weight;
      weightedSum += c.weight * c.score;
    }
  }

  const finalScore =
    activeWeightSum > 0 ? Math.round((weightedSum / activeWeightSum) * 100) / 100 : 0;

  const selectionMap: Record<string, string> = {};
  const uniqueSubjects = new Set<string>();
  for (const gid of groupIds) {
    const g = groupsById.get(gid);
    if (g) {
      selectionMap[g.subjectCode] = g.id;
      uniqueSubjects.add(g.subjectCode);
    }
  }

  let totalCredits = 0;
  for (const code of uniqueSubjects) {
    totalCredits += subjectsByCode.get(code)?.credits ?? 0;
  }

  return {
    groupIds: [...groupIds].sort(),
    selectionMap,
    finalScore,
    criteria,
    subjectCount: uniqueSubjects.size,
    totalCredits,
    attendanceDays: metrics.attendanceDays,
    totalStudyMinutes: metrics.totalStudyMinutes,
    totalIdleMinutes: metrics.totalIdleMinutes,
    weekendAttendanceDays: metrics.weekendAttendanceDays,
    earlyStudyMinutes: metrics.earlyStudyMinutes,
    lateStudyMinutes: metrics.lateStudyMinutes,
  };
}

export function compareCandidatePlans(
  a: Omit<CandidatePlan, 'rank'>,
  b: Omit<CandidatePlan, 'rank'>,
): number {
  if (a.finalScore !== b.finalScore) return b.finalScore - a.finalScore;
  if (a.attendanceDays !== b.attendanceDays) return a.attendanceDays - b.attendanceDays;
  if (a.totalIdleMinutes !== b.totalIdleMinutes) return a.totalIdleMinutes - b.totalIdleMinutes;
  const keyA = a.groupIds.join('|');
  const keyB = b.groupIds.join('|');
  return keyA.localeCompare(keyB);
}
