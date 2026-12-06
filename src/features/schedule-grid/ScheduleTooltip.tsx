import { formatDisplayDate } from '../../domain/engines/date.utils';
import type { OccupancySegment, ScheduleOccurrence, Subject } from '../../domain/models';
import { minutesToHHmm } from '../../shared/utils/time.utils';
import styles from './ScheduleGrid.module.scss';

interface ScheduleTooltipProps {
  segment: OccupancySegment;
  occurrencesById: Map<string, ScheduleOccurrence>;
  subjectsByCode: Map<string, Subject>;
  x: number;
  y: number;
}

export function ScheduleTooltip({
  segment,
  occurrencesById,
  subjectsByCode,
  x,
  y,
}: ScheduleTooltipProps) {
  const occs = segment.occurrenceIds
    .map((id) => occurrencesById.get(id))
    .filter((o): o is ScheduleOccurrence => Boolean(o));

  if (occs.length === 0) return null;

  const left = Math.min(window.innerWidth - 295, x + 12);
  const top = Math.min(window.innerHeight - 160, y + 12);

  return (
    <div className={styles.tooltip} style={{ left, top }} role="tooltip">
      <div style={{ fontWeight: 700, marginBottom: 4 }}>
        {segment.occupancyCount >= 2 ? 'TRÙNG LỊCH' : 'Lịch học'} ·{' '}
        {formatDisplayDate(segment.date)} ({minutesToHHmm(segment.startMinute)}–
        {minutesToHHmm(segment.endMinute)})
      </div>
      {occs.map((o) => {
        const subj = subjectsByCode.get(o.subjectCode);
        return (
          <div key={o.id} style={{ marginTop: 4, borderTop: '1px solid rgba(255,255,255,0.18)', paddingTop: 3 }}>
            <div>
              <strong>{o.subjectCode}</strong> – {subj?.name ?? ''}
            </div>
            <div>
              Tiết {o.periodStart}–{o.periodEnd} · GV: {o.teacher ?? 'Chưa rõ'} · Phòng:{' '}
              {o.roomText ?? 'Chưa rõ'}
            </div>
          </div>
        );
      })}
    </div>
  );
}
