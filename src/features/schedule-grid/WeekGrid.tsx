import { memo } from 'react';
import { ISO_WEEKDAYS } from '../../domain/constants/schedule.constants';
import { formatShortDayMonth, type SemesterWeek } from '../../domain/engines/date.utils';
import type { OccupancySegment } from '../../domain/models';
import { DayColumn, type PreviewOverlayItem } from './DayColumn';
import styles from './ScheduleGrid.module.scss';

interface WeekGridProps {
  week: SemesterWeek;
  datasetStartDate: string;
  datasetEndDate: string;
  dayColWidth: number;
  hourRowHeight: number;
  headerHeight: number;
  timeSeparatorHours: number[];
  segmentsByDate: Map<string, OccupancySegment[]>;
  previewsByDate: Map<string, PreviewOverlayItem[]>;
  onHoverSegment: (seg: OccupancySegment | null, e?: React.MouseEvent) => void;
  onClickSegment: (seg: OccupancySegment, e: React.MouseEvent) => void;
}

export const WeekGrid = memo(function WeekGrid({
  week,
  datasetStartDate,
  datasetEndDate,
  dayColWidth,
  hourRowHeight,
  headerHeight,
  timeSeparatorHours,
  segmentsByDate,
  previewsByDate,
  onHoverSegment,
  onClickSegment,
}: WeekGridProps) {
  const bodyHeight = 16 * hourRowHeight;
  const showDateSub = dayColWidth >= 28;

  return (
    <div className={styles.weekCard} data-testid={`week-grid-${week.weekIndex}`}>
      <div className={styles.weekMeta}>
        T{week.weekIndex} ({formatShortDayMonth(week.startDate)}–{formatShortDayMonth(week.endDate)})
      </div>
      <div className={styles.dayHeaders} style={{ height: headerHeight }}>
        {week.days.map((dateStr, idx) => (
          <div
            key={dateStr}
            className={styles.dayHeaderCell}
            style={{ width: dayColWidth, height: headerHeight }}
          >
            <span>{ISO_WEEKDAYS[idx].shortLabel}</span>
            {showDateSub ? (
              <span className={styles.dayHeaderSub}>{formatShortDayMonth(dateStr)}</span>
            ) : null}
          </div>
        ))}
      </div>
      <div className={styles.weekBody}>
        {week.days.map((dateStr) => {
          const isInRange = dateStr >= datasetStartDate && dateStr <= datasetEndDate;
          return (
            <DayColumn
              key={dateStr}
              date={dateStr}
              isInDatasetRange={isInRange}
              colWidth={dayColWidth}
              bodyHeight={bodyHeight}
              hourRowHeight={hourRowHeight}
              timeSeparatorHours={timeSeparatorHours}
              segments={segmentsByDate.get(dateStr) ?? []}
              previews={previewsByDate.get(dateStr) ?? []}
              onHoverSegment={onHoverSegment}
              onClickSegment={onClickSegment}
            />
          );
        })}
      </div>
    </div>
  );
});
