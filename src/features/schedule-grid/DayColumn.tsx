import { memo } from 'react';
import { clsx } from 'clsx';
import {
  CALENDAR_START_HOUR,
  CALENDAR_START_MINUTE,
  CALENDAR_TOTAL_MINUTES,
} from '../../domain/constants/schedule.constants';
import type { OccupancySegment, ScheduleOccurrence } from '../../domain/models';
import styles from './ScheduleGrid.module.scss';

export interface PreviewOverlayItem {
  occurrence: ScheduleOccurrence;
  isConflict: boolean;
}

interface DayColumnProps {
  date: string;
  isInDatasetRange: boolean;
  colWidth: number;
  bodyHeight: number;
  hourRowHeight: number;
  timeSeparatorHours: number[];
  segments: OccupancySegment[];
  previews: PreviewOverlayItem[];
  onHoverSegment: (seg: OccupancySegment | null, e?: React.MouseEvent) => void;
  onClickSegment: (seg: OccupancySegment, e: React.MouseEvent) => void;
}

export const DayColumn = memo(function DayColumn({
  date,
  isInDatasetRange,
  colWidth,
  bodyHeight,
  hourRowHeight,
  timeSeparatorHours,
  segments,
  previews,
  onHoverSegment,
  onClickSegment,
}: DayColumnProps) {
  return (
    <div
      className={clsx(styles.dayColumn, !isInDatasetRange && styles.dayInactive)}
      style={{ width: colWidth, height: bodyHeight }}
      data-date={date}
    >
      {Array.from({ length: 16 }, (_, idx) => (
        <div
          key={idx}
          className={styles.hourGridLine}
          style={{ top: idx * hourRowHeight }}
        />
      ))}

      {timeSeparatorHours.map((h) => {
        const offsetHours = h - CALENDAR_START_HOUR;
        if (offsetHours < 0 || offsetHours > 16) return null;
        return (
          <div
            key={h}
            className={styles.separatorLine}
            style={{ top: offsetHours * hourRowHeight - 1 }}
          />
        );
      })}

      {segments.map((seg, idx) => {
        const clampedStart = Math.max(CALENDAR_START_MINUTE, seg.startMinute);
        const clampedEnd = Math.min(
          CALENDAR_START_MINUTE + CALENDAR_TOTAL_MINUTES,
          seg.endMinute,
        );
        if (clampedEnd <= clampedStart) return null;

        const topPct = ((clampedStart - CALENDAR_START_MINUTE) / CALENDAR_TOTAL_MINUTES) * 100;
        const heightPct = ((clampedEnd - clampedStart) / CALENDAR_TOTAL_MINUTES) * 100;
        const isConflict = seg.occupancyCount >= 2;

        return (
          <div
            key={`${seg.startMinute}-${seg.endMinute}-${idx}`}
            className={clsx(
              styles.block,
              isConflict ? styles.blockConflict : styles.blockSelected,
            )}
            style={{
              top: `${topPct}%`,
              height: `${heightPct}%`,
            }}
            data-testid={isConflict ? 'calendar-conflict-block' : 'calendar-schedule-block'}
            data-date={seg.date}
            onMouseEnter={(e) => onHoverSegment(seg, e)}
            onMouseMove={(e) => onHoverSegment(seg, e)}
            onMouseLeave={() => onHoverSegment(null)}
            onClick={(e) => onClickSegment(seg, e)}
          />
        );
      })}

      {previews.map((p, idx) => {
        const clampedStart = Math.max(CALENDAR_START_MINUTE, p.occurrence.startMinute);
        const clampedEnd = Math.min(
          CALENDAR_START_MINUTE + CALENDAR_TOTAL_MINUTES,
          p.occurrence.endMinute,
        );
        if (clampedEnd <= clampedStart) return null;

        const topPct = ((clampedStart - CALENDAR_START_MINUTE) / CALENDAR_TOTAL_MINUTES) * 100;
        const heightPct = ((clampedEnd - clampedStart) / CALENDAR_TOTAL_MINUTES) * 100;

        return (
          <div
            key={`prev-${idx}`}
            className={p.isConflict ? styles.blockPreviewConflict : styles.blockPreviewOk}
            style={{ top: `${topPct}%`, height: `${heightPct}%` }}
            data-testid="calendar-preview-block"
          />
        );
      })}
    </div>
  );
});
