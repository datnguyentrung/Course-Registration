import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CALENDAR_START_HOUR } from '../../domain/constants/schedule.constants';
import { doOccurrencesOverlap } from '../../domain/engines/conflict.engine';
import { getSemesterWeeks, type SemesterWeek } from '../../domain/engines/date.utils';
import { computeOccupancySegments } from '../../domain/engines/occupancy.engine';
import type { OccupancySegment, ScheduleOccurrence } from '../../domain/models';
import { Button } from '../../shared/components';
import { useSelectionStore } from '../../stores/selection.store';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import type { PreviewOverlayItem } from './DayColumn';
import { GridModeSelector } from './GridModeSelector';
import { GridZoomControl } from './GridZoomControl';
import styles from './ScheduleGrid.module.scss';
import { SchedulePopover } from './SchedulePopover';
import { ScheduleTooltip } from './ScheduleTooltip';
import { WeekGrid } from './WeekGrid';

export function SemesterGrid() {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const normalizedMap = useWorkspaceStore((s) => s.normalizedMap);
  const missingPeriods = useWorkspaceStore((s) => s.missingPeriods);

  const selectionMap = useSelectionStore((s) => s.selectionMap);

  const hoveredGroupId = useUiStore((s) => s.hoveredGroupId);
  const previewCandidateGroupIds = useUiStore((s) => s.previewCandidateGroupIds);
  const setPreviewCandidateGroupIds = useUiStore((s) => s.setPreviewCandidateGroupIds);
  const setHighlightedGroupId = useUiStore((s) => s.setHighlightedGroupId);
  const calendarLayoutMode = useUiStore((s) => s.calendarLayoutMode);
  const zoomLevel = useUiStore((s) => s.zoomLevel);
  const timeSeparatorHours = useUiStore((s) => s.timeSeparatorHours);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(1200);

  const [hoverInfo, setHoverInfo] = useState<{
    segment: OccupancySegment;
    x: number;
    y: number;
  } | null>(null);

  const [popoverInfo, setPopoverInfo] = useState<{
    segment: OccupancySegment;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const dayColWidth = Math.round(16 * zoomLevel);
  const hourRowHeight = Math.round(14 * zoomLevel);
  const headerHeight = dayColWidth >= 28 ? 28 : 20;
  const weekWidth = dayColWidth * 7 + 2;
  const hourAxisWidth = 28;

  const weeks = useMemo(() => {
    if (!activeDataset) return [];
    return getSemesterWeeks(activeDataset.dataset.startDate, activeDataset.dataset.endDate);
  }, [activeDataset]);

  const subjectsByCode = useMemo(
    () => new Map(activeDataset?.subjects.map((s) => [s.code, s]) ?? []),
    [activeDataset],
  );
  const groupsById = useMemo(
    () => new Map(activeDataset?.groups.map((g) => [g.id, g]) ?? []),
    [activeDataset],
  );

  const isPeriodProfileComplete = missingPeriods.length === 0;

  // Compute displayed occurrences (candidate preview overrides selection ONLY visually if active)
  const displayedGroupIds = useMemo(() => {
    if (previewCandidateGroupIds && previewCandidateGroupIds.length > 0) {
      return previewCandidateGroupIds;
    }
    return Object.values(selectionMap);
  }, [previewCandidateGroupIds, selectionMap]);

  const { segmentsByDate, occurrencesById, selectedOccs } = useMemo(() => {
    if (!isPeriodProfileComplete) {
      return {
        segmentsByDate: new Map<string, OccupancySegment[]>(),
        occurrencesById: new Map<string, ScheduleOccurrence>(),
        selectedOccs: [] as ScheduleOccurrence[],
      };
    }

    const occs: ScheduleOccurrence[] = [];
    const occMap = new Map<string, ScheduleOccurrence>();
    for (const gid of displayedGroupIds) {
      const list = normalizedMap.get(gid)?.occurrences ?? [];
      for (const o of list) {
        occs.push(o);
        occMap.set(o.id, o);
      }
    }

    const segments = computeOccupancySegments(occs);
    const byDate = new Map<string, OccupancySegment[]>();
    for (const seg of segments) {
      const arr = byDate.get(seg.date);
      if (arr) arr.push(seg);
      else byDate.set(seg.date, [seg]);
    }
    return { segmentsByDate: byDate, occurrencesById: occMap, selectedOccs: occs };
  }, [displayedGroupIds, normalizedMap, isPeriodProfileComplete]);

  // Hover preview overlay (isolated; respects BR-15)
  const previewsByDate = useMemo(() => {
    const map = new Map<string, PreviewOverlayItem[]>();
    if (!hoveredGroupId || !isPeriodProfileComplete || previewCandidateGroupIds) {
      return map;
    }
    const hoveredGroup = groupsById.get(hoveredGroupId);
    const hoveredOccs = normalizedMap.get(hoveredGroupId)?.occurrences ?? [];
    if (!hoveredGroup || hoveredOccs.length === 0) return map;

    const activeOtherOccs = selectedOccs.filter(
      (o) => o.subjectCode !== hoveredGroup.subjectCode,
    );

    for (const hOcc of hoveredOccs) {
      const isConflict = activeOtherOccs.some((a) => doOccurrencesOverlap(a, hOcc));
      const arr = map.get(hOcc.date);
      const item: PreviewOverlayItem = { occurrence: hOcc, isConflict };
      if (arr) arr.push(item);
      else map.set(hOcc.date, [item]);
    }
    return map;
  }, [
    hoveredGroupId,
    isPeriodProfileComplete,
    previewCandidateGroupIds,
    groupsById,
    normalizedMap,
    selectedOccs,
  ]);

  const weekRows = useMemo((): SemesterWeek[][] => {
    if (weeks.length === 0) return [];
    if (calendarLayoutMode === 'SINGLE_ROW') {
      return [weeks];
    }
    if (calendarLayoutMode === 'DOUBLE_ROW') {
      const mid = Math.ceil(weeks.length / 2);
      return [weeks.slice(0, mid), weeks.slice(mid)].filter((r) => r.length > 0);
    }
    // AUTO_WRAP
    const available = Math.max(weekWidth, containerWidth - hourAxisWidth - 28);
    const perRow = Math.max(1, Math.floor(available / weekWidth));
    const rows: SemesterWeek[][] = [];
    for (let i = 0; i < weeks.length; i += perRow) {
      rows.push(weeks.slice(i, i + perRow));
    }
    return rows;
  }, [weeks, calendarLayoutMode, containerWidth, weekWidth]);

  const handleHoverSegment = useCallback((seg: OccupancySegment | null, e?: React.MouseEvent) => {
    if (!seg || !e) {
      setHoverInfo(null);
      return;
    }
    setHoverInfo({ segment: seg, x: e.clientX, y: e.clientY });
  }, []);

  const handleClickSegment = useCallback(
    (seg: OccupancySegment, e: React.MouseEvent) => {
      setPopoverInfo({ segment: seg, x: e.clientX, y: e.clientY });
      if (seg.groupIds.length > 0) {
        setHighlightedGroupId(seg.groupIds[0]);
      }
    },
    [setHighlightedGroupId],
  );

  if (!activeDataset) return null;

  return (
    <div className={styles.wrapper} data-testid="semester-schedule-grid">
      <div className={styles.controlsBar}>
        <div className={styles.controlsGroup}>
          <GridModeSelector />
          <GridZoomControl />
        </div>
        <div className={styles.legend}>
          <span className={styles.legendItem}>
            <span className={styles.swatch} style={{ backgroundColor: '#FFFFFF' }} />
            Trống
          </span>
          <span className={styles.legendItem}>
            <span className={styles.swatch} style={{ backgroundColor: '#66CA88' }} />
            Đã chọn
          </span>
          <span className={styles.legendItem}>
            <span className={styles.swatch} style={{ backgroundColor: '#EF4444' }} />
            Trùng lịch
          </span>
          <span className={styles.legendItem}>
            <span className={styles.swatch} style={{ backgroundColor: '#E5E7EB' }} />
            Ngoài học kỳ
          </span>
        </div>
      </div>

      {previewCandidateGroupIds ? (
        <div className={styles.previewBanner} data-testid="candidate-preview-banner">
          <span>
            Đang xem trước phương án gợi ý ({previewCandidateGroupIds.length} nhóm). Phương án
            hiện tại của bạn không bị thay đổi.
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setPreviewCandidateGroupIds(null)}
            data-testid="exit-preview-btn"
          >
            <X size={13} /> Thoát xem trước
          </Button>
        </div>
      ) : null}

      {!isPeriodProfileComplete ? (
        <div className={styles.incompleteBanner} data-testid="incomplete-period-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} />
            <span>
              Chưa cấu hình đầy đủ giờ cho các tiết học ({missingPeriods.join(', ')}). Calendar
              tạm ẩn các khối lịch để tránh hiển thị sai giờ.
            </span>
          </div>
          <Link to="/settings">
            <Button size="sm" variant="primary">
              Cấu hình bảng tiết học
            </Button>
          </Link>
        </div>
      ) : null}

      <div ref={scrollRef} className={styles.scrollArea} data-testid={`grid-layout-${calendarLayoutMode}`}>
        {weekRows.map((rowWeeks, rowIdx) => (
          <div key={rowIdx} className={styles.gridRow} data-testid={`grid-row-${rowIdx}`}>
            <div className={styles.hourAxis} style={{ width: hourAxisWidth }}>
              <div
                className={styles.hourAxisTopSpacer}
                style={{ height: 18 + headerHeight }}
              />
              {Array.from({ length: 16 }, (_, idx) => (
                <div
                  key={idx}
                  className={styles.hourCell}
                  style={{ height: hourRowHeight }}
                >
                  {CALENDAR_START_HOUR + idx}
                </div>
              ))}
            </div>
            {rowWeeks.map((week) => (
              <WeekGrid
                key={week.weekIndex}
                week={week}
                datasetStartDate={activeDataset.dataset.startDate}
                datasetEndDate={activeDataset.dataset.endDate}
                dayColWidth={dayColWidth}
                hourRowHeight={hourRowHeight}
                headerHeight={headerHeight}
                timeSeparatorHours={timeSeparatorHours}
                segmentsByDate={segmentsByDate}
                previewsByDate={previewsByDate}
                onHoverSegment={handleHoverSegment}
                onClickSegment={handleClickSegment}
              />
            ))}
          </div>
        ))}
      </div>

      {hoverInfo && !popoverInfo ? (
        <ScheduleTooltip
          segment={hoverInfo.segment}
          occurrencesById={occurrencesById}
          subjectsByCode={subjectsByCode}
          x={hoverInfo.x}
          y={hoverInfo.y}
        />
      ) : null}

      {popoverInfo ? (
        <SchedulePopover
          segment={popoverInfo.segment}
          occurrencesById={occurrencesById}
          subjectsByCode={subjectsByCode}
          groupsById={groupsById}
          x={popoverInfo.x}
          y={popoverInfo.y}
          onClose={() => setPopoverInfo(null)}
          onFocusGroup={(gid) => setHighlightedGroupId(gid)}
        />
      ) : null}
    </div>
  );
}
