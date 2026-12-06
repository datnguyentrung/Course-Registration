import { ISO_WEEKDAYS } from '../../domain/constants/schedule.constants';
import { formatDisplayDate } from '../../domain/engines/date.utils';
import type { CourseGroup } from '../../domain/models';
import { Badge } from '../../shared/components';
import styles from './CourseTable.module.scss';

export function ScheduleDetailRow({ group }: { group: CourseGroup }) {
  return (
    <div className={styles.ruleGrid} data-testid={`schedule-detail-${group.id}`}>
      {group.scheduleRules.length === 0 ? (
        <span style={{ fontSize: 12, color: '#64748B' }}>Không có quy tắc lịch học.</span>
      ) : (
        group.scheduleRules.map((rule) => {
          const dayLabel =
            ISO_WEEKDAYS.find((w) => w.value === rule.weekday)?.fullLabel ??
            `Thứ ${rule.weekday}`;
          return (
            <div key={rule.id} className={styles.ruleItem}>
              <Badge variant={rule.type === 'PRACTICE' ? 'info' : 'neutral'}>{rule.type}</Badge>
              <strong>{dayLabel}</strong>
              <span>
                Tiết {rule.periodStart}–{rule.periodEnd}
              </span>
              <span>
                {formatDisplayDate(rule.startDate)} → {formatDisplayDate(rule.endDate)} (
                {rule.recurrence})
              </span>
              <span>GV: {rule.teacher ?? 'Chưa rõ'}</span>
              {rule.rawText ? (
                <span style={{ color: '#64748B', fontStyle: 'italic' }}>{rule.rawText}</span>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}
