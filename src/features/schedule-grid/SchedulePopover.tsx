import { useEffect } from 'react';
import { X } from 'lucide-react';
import { formatDisplayDate } from '../../domain/engines/date.utils';
import type { CourseGroup, OccupancySegment, ScheduleOccurrence, Subject } from '../../domain/models';
import { Badge, Button } from '../../shared/components';
import { minutesToHHmm } from '../../shared/utils/time.utils';
import styles from './ScheduleGrid.module.scss';

interface SchedulePopoverProps {
  segment: OccupancySegment;
  occurrencesById: Map<string, ScheduleOccurrence>;
  subjectsByCode: Map<string, Subject>;
  groupsById: Map<string, CourseGroup>;
  x: number;
  y: number;
  onClose: () => void;
  onFocusGroup: (groupId: string) => void;
}

export function SchedulePopover({
  segment,
  occurrencesById,
  subjectsByCode,
  groupsById,
  x,
  y,
  onClose,
  onFocusGroup,
}: SchedulePopoverProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const occs = segment.occurrenceIds
    .map((id) => occurrencesById.get(id))
    .filter((o): o is ScheduleOccurrence => Boolean(o));

  const left = Math.max(12, Math.min(window.innerWidth - 356, x + 10));
  const top = Math.max(60, Math.min(window.innerHeight - 380, y + 10));

  return (
    <div className={styles.popover} style={{ left, top }} role="dialog" aria-label="Chi tiết buổi học">
      <div className={styles.popoverHeader}>
        <span>
          {segment.occupancyCount >= 2 ? 'Chi tiết trùng lịch' : 'Chi tiết buổi học'} ·{' '}
          {formatDisplayDate(segment.date)}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          <X size={15} />
        </button>
      </div>
      <div className={styles.popoverBody}>
        <div style={{ fontSize: 12, color: '#64748B' }}>
          Khung giờ đoạn chiếm dụng:{' '}
          <strong>
            {minutesToHHmm(segment.startMinute)} – {minutesToHHmm(segment.endMinute)}
          </strong>
        </div>
        {occs.map((occ) => {
          const subj = subjectsByCode.get(occ.subjectCode);
          const group = groupsById.get(occ.groupId);
          return (
            <div key={occ.id} className={styles.popoverEntry}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>
                  {occ.subjectCode} · Nhóm {group?.group ?? '-'}
                  {group?.subgroup ? `.${group.subgroup}` : ''}
                </strong>
                <Badge variant={segment.occupancyCount >= 2 ? 'danger' : 'success'}>
                  {occ.type}
                </Badge>
              </div>
              <div>{subj?.name}</div>
              <div style={{ color: '#64748B' }}>
                Tiết {occ.periodStart}–{occ.periodEnd} ({minutesToHHmm(occ.startMinute)}–
                {minutesToHHmm(occ.endMinute)})
              </div>
              <div style={{ color: '#64748B' }}>
                GV: {occ.teacher ?? 'Chưa rõ'} · Phòng: {occ.roomText ?? 'Chưa rõ'}
              </div>
              {occ.locationText ? (
                <div style={{ color: '#64748B' }}>Địa điểm: {occ.locationText}</div>
              ) : null}
              <div style={{ marginTop: 4 }}>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    onFocusGroup(occ.groupId);
                    onClose();
                  }}
                >
                  Tìm dòng trong bảng
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
