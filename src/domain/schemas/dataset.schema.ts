import { z } from 'zod';
import { compareIsoDates, getIsoWeekday, isValidIsoDate } from '../engines/date.utils';
import type { DatasetFile } from '../models';

export interface ValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  field: string;
  location: string;
  message: string;
}

export interface DatasetValidationSummary {
  subjectCount: number;
  groupCount: number;
  subgroupCount: number;
  ruleCount: number;
  startDate: string;
  endDate: string;
  hasPeriodDefinitions: boolean;
}

export interface DatasetValidationResult {
  valid: boolean;
  data?: DatasetFile;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  summary?: DatasetValidationSummary;
}

const isoDateSchema = z
  .string()
  .refine(isValidIsoDate, { message: 'Định dạng ngày phải là YYYY-MM-DD hợp lệ theo lịch' });

const periodDefinitionSchema = z
  .object({
    period: z.number().int().min(1, 'Số tiết phải >= 1'),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
  })
  .refine((p) => p.startMinute < p.endMinute, {
    message: 'startMinute phải nhỏ hơn endMinute',
  });

const scheduleRuleSchema = z.object({
  id: z.string().min(1, 'ID quy tắc lịch không được để trống'),
  weekday: z.number().int().min(1, 'Thứ ISO phải từ 1 (Thứ 2) đến 7 (Chủ nhật)').max(7),
  periodStart: z.number().int().min(1, 'Tiết bắt đầu phải >= 1'),
  periodEnd: z.number().int().min(1, 'Tiết kết thúc phải >= 1'),
  teacher: z.string().nullable(),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  recurrence: z.enum(['ONCE', 'WEEKLY']),
  type: z.enum(['UNSPECIFIED', 'THEORY', 'PRACTICE', 'LAB', 'EXAM']),
  sourceRow: z.number().int().optional(),
  rawText: z.string().optional(),
  exceptionDates: z.array(isoDateSchema).optional(),
});

const courseGroupSchema = z.object({
  id: z.string().min(1, 'ID nhóm học phần không được để trống'),
  subjectCode: z.string().min(1, 'Mã học phần của nhóm không được để trống'),
  group: z.string().min(1, 'Tên nhóm không được để trống'),
  subgroup: z.string().nullable(),
  className: z.string().nullable(),
  sourceG: z.unknown(),
  sourceH: z.unknown(),
  roomText: z.string().nullable(),
  locationText: z.string().nullable(),
  sourceRow: z.number().int().optional(),
  scheduleRules: z.array(scheduleRuleSchema),
});

const subjectSchema = z.object({
  code: z.string().min(1, 'Mã học phần không được để trống'),
  name: z.string().min(1, 'Tên học phần không được để trống'),
  credits: z.number().positive('Số tín chỉ phải > 0'),
});

const datasetMetadataSchema = z.object({
  id: z.string().min(1, 'Dataset ID không được để trống'),
  name: z.string().min(1, 'Tên Dataset không được để trống'),
  semesterCode: z.string().min(1, 'Mã học kỳ không được để trống'),
  timezone: z.string().min(1, 'Timezone không được để trống'),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  dateRangeSource: z.string().optional(),
  sourceFile: z.string().optional(),
});

export const datasetFileSchema = z.object({
  schemaVersion: z.literal(1, {
    message: 'schemaVersion phải bằng 1',
  }),
  dataset: datasetMetadataSchema,
  periodDefinitions: z.array(periodDefinitionSchema).nullable(),
  subjects: z.array(subjectSchema).min(1, 'Dataset phải có ít nhất 1 học phần'),
  groups: z.array(courseGroupSchema).min(1, 'Dataset phải có ít nhất 1 nhóm học phần'),
});

export function validateDatasetFile(raw: unknown): DatasetValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const parsed = datasetFileSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const pathStr = issue.path.length > 0 ? issue.path.join('.') : 'root';
      errors.push({
        severity: 'error',
        code: 'SCHEMA_VALIDATION_ERROR',
        field: pathStr,
        location: pathStr,
        message: issue.message,
      });
    }
    return { valid: false, errors, warnings };
  }

  const data: DatasetFile = parsed.data;

  // Check dataset startDate <= endDate
  if (compareIsoDates(data.dataset.startDate, data.dataset.endDate) > 0) {
    errors.push({
      severity: 'error',
      code: 'INVALID_DATASET_DATE_RANGE',
      field: 'dataset.startDate / dataset.endDate',
      location: 'dataset',
      message: `Ngày bắt đầu (${data.dataset.startDate}) phải nhỏ hơn hoặc bằng ngày kết thúc (${data.dataset.endDate})`,
    });
  }

  // Unique subject codes
  const subjectCodes = new Set<string>();
  data.subjects.forEach((subj, idx) => {
    if (subjectCodes.has(subj.code)) {
      errors.push({
        severity: 'error',
        code: 'DUPLICATE_SUBJECT_CODE',
        field: 'code',
        location: `subjects[${idx}] (${subj.code})`,
        message: `Trùng mã học phần "${subj.code}"`,
      });
    }
    subjectCodes.add(subj.code);
  });

  // Unique group IDs, subject references, rules validation
  const groupIds = new Set<string>();
  const ruleIds = new Set<string>();
  let totalRules = 0;
  let subgroupCount = 0;

  data.groups.forEach((group, gIdx) => {
    const gLoc = `groups[${gIdx}] (${group.id})`;

    if (groupIds.has(group.id)) {
      errors.push({
        severity: 'error',
        code: 'DUPLICATE_GROUP_ID',
        field: 'id',
        location: gLoc,
        message: `Trùng ID nhóm học phần "${group.id}"`,
      });
    }
    groupIds.add(group.id);

    if (!subjectCodes.has(group.subjectCode)) {
      errors.push({
        severity: 'error',
        code: 'UNKNOWN_SUBJECT_CODE',
        field: 'subjectCode',
        location: gLoc,
        message: `Nhóm "${group.id}" tham chiếu tới mã học phần không tồn tại "${group.subjectCode}"`,
      });
    }

    if (group.subgroup !== null) {
      subgroupCount++;
    }

    if (group.scheduleRules.length === 0) {
      warnings.push({
        severity: 'warning',
        code: 'EMPTY_SCHEDULE_RULES',
        field: 'scheduleRules',
        location: gLoc,
        message: `Nhóm "${group.id}" không có quy tắc lịch học nào`,
      });
    }

    const ruleSignatures = new Set<string>();

    group.scheduleRules.forEach((rule, rIdx) => {
      totalRules++;
      const rLoc = `${gLoc}.scheduleRules[${rIdx}] (${rule.id})`;

      if (ruleIds.has(rule.id)) {
        errors.push({
          severity: 'error',
          code: 'DUPLICATE_RULE_ID',
          field: 'id',
          location: rLoc,
          message: `Trùng ID quy tắc lịch "${rule.id}"`,
        });
      }
      ruleIds.add(rule.id);

      if (rule.periodStart > rule.periodEnd) {
        errors.push({
          severity: 'error',
          code: 'INVALID_PERIOD_RANGE',
          field: 'periodStart / periodEnd',
          location: rLoc,
          message: `Tiết bắt đầu (${rule.periodStart}) lớn hơn tiết kết thúc (${rule.periodEnd})`,
        });
      }

      if (compareIsoDates(rule.startDate, rule.endDate) > 0) {
        errors.push({
          severity: 'error',
          code: 'INVALID_RULE_DATE_RANGE',
          field: 'startDate / endDate',
          location: rLoc,
          message: `Ngày bắt đầu (${rule.startDate}) lớn hơn ngày kết thúc (${rule.endDate})`,
        });
      }

      if (rule.recurrence === 'ONCE' && rule.startDate !== rule.endDate) {
        warnings.push({
          severity: 'warning',
          code: 'ONCE_DATE_MISMATCH',
          field: 'startDate / endDate',
          location: rLoc,
          message: `Lịch ONCE có startDate (${rule.startDate}) khác endDate (${rule.endDate})`,
        });
      }

      if (
        rule.recurrence === 'ONCE' &&
        isValidIsoDate(rule.startDate) &&
        getIsoWeekday(rule.startDate) !== rule.weekday
      ) {
        warnings.push({
          severity: 'warning',
          code: 'ONCE_WEEKDAY_MISMATCH',
          field: 'weekday',
          location: rLoc,
          message: `Ngày ${rule.startDate} có thứ ISO là ${getIsoWeekday(rule.startDate)}, khác với weekday=${rule.weekday}`,
        });
      }

      // Check outside dataset range
      if (
        compareIsoDates(rule.startDate, data.dataset.startDate) < 0 ||
        compareIsoDates(rule.endDate, data.dataset.endDate) > 0
      ) {
        warnings.push({
          severity: 'warning',
          code: 'RULE_OUTSIDE_DATASET_RANGE',
          field: 'startDate / endDate',
          location: rLoc,
          message: `Quy tắc lịch (${rule.startDate} → ${rule.endDate}) nằm ngoài phạm vi Dataset (${data.dataset.startDate} → ${data.dataset.endDate})`,
        });
      }

      // Duplicate rule signature detection within group
      const sig = `${rule.weekday}|${rule.periodStart}|${rule.periodEnd}|${rule.startDate}|${rule.endDate}|${rule.recurrence}|${rule.type}`;
      if (ruleSignatures.has(sig)) {
        warnings.push({
          severity: 'warning',
          code: 'DUPLICATE_SCHEDULE_RULE',
          field: 'scheduleRules',
          location: rLoc,
          message: `Phát hiện quy tắc lịch trùng lặp hoàn toàn trong nhóm "${group.id}"`,
        });
      }
      ruleSignatures.add(sig);

      if (!rule.teacher) {
        warnings.push({
          severity: 'warning',
          code: 'MISSING_TEACHER',
          field: 'teacher',
          location: rLoc,
          message: `Thiếu thông tin giảng viên`,
        });
      }
    });
  });

  if (data.periodDefinitions === null) {
    warnings.push({
      severity: 'warning',
      code: 'MISSING_PERIOD_DEFINITIONS',
      field: 'periodDefinitions',
      location: 'periodDefinitions',
      message:
        'Dataset chưa kèm bảng giờ tiết học (periodDefinitions = null). Cần cấu hình Period Profile trong Cài đặt để hiển thị Calendar và Auto Scheduling.',
    });
  }

  return {
    valid: errors.length === 0,
    data: errors.length === 0 ? data : undefined,
    errors,
    warnings,
    summary: {
      subjectCount: data.subjects.length,
      groupCount: data.groups.length,
      subgroupCount,
      ruleCount: totalRules,
      startDate: data.dataset.startDate,
      endDate: data.dataset.endDate,
      hasPeriodDefinitions: data.periodDefinitions !== null && data.periodDefinitions.length > 0,
    },
  };
}
