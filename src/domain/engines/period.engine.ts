import type { CourseGroup, PeriodDefinition, PeriodProfile } from '../models';

export interface PeriodResolution {
  valid: boolean;
  startMinute: number;
  endMinute: number;
  missingPeriods: number[];
}

export interface PeriodProfileValidationResult {
  valid: boolean;
  errors: string[];
  missingPeriods: number[];
}

export function getRequiredPeriods(groups: readonly CourseGroup[]): number[] {
  const periods = new Set<number>();
  for (const g of groups) {
    for (const r of g.scheduleRules) {
      for (let p = r.periodStart; p <= r.periodEnd; p++) {
        periods.add(p);
      }
    }
  }
  return Array.from(periods).sort((a, b) => a - b);
}

export function validatePeriodProfile(
  periods: readonly PeriodDefinition[],
  requiredPeriods: readonly number[] = [],
): PeriodProfileValidationResult {
  const errors: string[] = [];
  const seen = new Set<number>();
  const sorted = [...periods].sort((a, b) => a.period - b.period);

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    if (!Number.isInteger(cur.period) || cur.period < 1) {
      errors.push(`Số tiết ${cur.period} không hợp lệ (phải là số nguyên >= 1).`);
    }
    if (seen.has(cur.period)) {
      errors.push(`Tiết ${cur.period} bị khai báo trùng lặp.`);
    }
    seen.add(cur.period);

    if (cur.startMinute < 0 || cur.endMinute > 1440 || cur.startMinute >= cur.endMinute) {
      errors.push(`Khoảng giờ của tiết ${cur.period} không hợp lệ.`);
    }

    if (i > 0) {
      const prev = sorted[i - 1];
      if (cur.startMinute < prev.endMinute) {
        errors.push(`Tiết ${cur.period} bị chồng lấn thời gian với tiết ${prev.period}.`);
      }
    }
  }

  const missingPeriods = requiredPeriods.filter((p) => !seen.has(p));
  if (missingPeriods.length > 0) {
    errors.push(`Thiếu cấu hình giờ cho các tiết: ${missingPeriods.join(', ')}.`);
  }

  return {
    valid: errors.length === 0 && missingPeriods.length === 0,
    errors,
    missingPeriods,
  };
}

export function buildPeriodMap(profile: PeriodProfile | null): Map<number, PeriodDefinition> {
  const map = new Map<number, PeriodDefinition>();
  if (!profile) return map;
  for (const def of profile.periods) {
    map.set(def.period, def);
  }
  return map;
}

export function resolvePeriodRange(
  periodStart: number,
  periodEnd: number,
  periodMap: Map<number, PeriodDefinition>,
): PeriodResolution {
  const missingPeriods: number[] = [];
  let minStart = Infinity;
  let maxEnd = -Infinity;

  for (let p = periodStart; p <= periodEnd; p++) {
    const def = periodMap.get(p);
    if (!def) {
      missingPeriods.push(p);
    } else {
      if (def.startMinute < minStart) minStart = def.startMinute;
      if (def.endMinute > maxEnd) maxEnd = def.endMinute;
    }
  }

  if (missingPeriods.length > 0 || !Number.isFinite(minStart) || !Number.isFinite(maxEnd)) {
    return {
      valid: false,
      startMinute: 0,
      endMinute: 0,
      missingPeriods,
    };
  }

  return {
    valid: true,
    startMinute: minStart,
    endMinute: maxEnd,
    missingPeriods: [],
  };
}

export function getPeriodProfileSignature(profile: PeriodProfile | null): string {
  if (!profile) return 'none';
  return `${profile.id}:${profile.periods
    .slice()
    .sort((a, b) => a.period - b.period)
    .map((p) => `${p.period}=${p.startMinute}-${p.endMinute}`)
    .join(',')}`;
}
