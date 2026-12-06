import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Copy, ImageDown, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { ISO_WEEKDAYS } from '../../domain/constants/schedule.constants';
import { detectConflicts } from '../../domain/engines/conflict.engine';
import { formatDisplayDate } from '../../domain/engines/date.utils';
import { computeScheduleMetrics } from '../../domain/engines/ranking.engine';
import type { CourseGroup, ScheduleOccurrence, Subject } from '../../domain/models';
import { Badge, Button, EmptyState, Modal } from '../../shared/components';
import { formatDurationMinutes } from '../../shared/utils/time.utils';
import { useSelectionStore } from '../../stores/selection.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import { copySummaryPngToClipboard, exportSummaryToSvg } from './exportSummaryImage';
import styles from './SelectionSummaryModal.module.scss';

interface SelectionSummaryModalProps {
  open: boolean;
  onClose: () => void;
}

interface SummaryRow {
  subject: Subject;
  group: CourseGroup;
  teachers: string;
  isLocked: boolean;
  isConflicting: boolean;
}

export function SelectionSummaryModal({ open, onClose }: SelectionSummaryModalProps) {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const plans = useWorkspaceStore((s) => s.plans);
  const activePlanId = useWorkspaceStore((s) => s.activePlanId);
  const normalizedMap = useWorkspaceStore((s) => s.normalizedMap);
  const rankingPreferences = useWorkspaceStore((s) => s.rankingPreferences);

  const selectionMap = useSelectionStore((s) => s.selectionMap);
  const lockedGroupIds = useSelectionStore((s) => s.lockedGroupIds);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activePlanId) ?? null,
    [plans, activePlanId],
  );

  const summaryData = useMemo(() => {
    if (!activeDataset) {
      return {
        rows: [] as SummaryRow[],
        totalCredits: 0,
        attendanceDays: 0,
        totalStudyMinutes: 0,
        conflictCount: 0,
        totalConflictMinutes: 0,
      };
    }

    const subjMap = new Map(activeDataset.subjects.map((s) => [s.code, s]));
    const groupMap = new Map(activeDataset.groups.map((g) => [g.id, g]));
    const lockedSet = new Set(lockedGroupIds);

    const occs: ScheduleOccurrence[] = [];
    for (const gid of Object.values(selectionMap)) {
      const list = normalizedMap.get(gid)?.occurrences ?? [];
      for (const o of list) occs.push(o);
    }

    const conflicts = detectConflicts(occs);
    const metrics = computeScheduleMetrics(occs, rankingPreferences);

    const rows: SummaryRow[] = [];
    let totalCredits = 0;

    for (const [subjectCode, groupId] of Object.entries(selectionMap)) {
      const subject = subjMap.get(subjectCode);
      const group = groupMap.get(groupId);
      if (!subject || !group) continue;

      totalCredits += subject.credits;
      const teachers = Array.from(
        new Set(
          group.scheduleRules
            .map((r) => r.teacher?.trim())
            .filter((t): t is string => Boolean(t)),
        ),
      ).join(', ');

      rows.push({
        subject,
        group,
        teachers: teachers || '-',
        isLocked: lockedSet.has(group.id),
        isConflicting: conflicts.conflictingGroupIds.has(group.id),
      });
    }

    rows.sort((a, b) => a.subject.code.localeCompare(b.subject.code));

    return {
      rows,
      totalCredits,
      attendanceDays: metrics.attendanceDays,
      totalStudyMinutes: metrics.totalStudyMinutes,
      conflictCount: conflicts.conflictCount,
      totalConflictMinutes: conflicts.totalConflictMinutes,
    };
  }, [activeDataset, selectionMap, lockedGroupIds, normalizedMap, rankingPreferences]);

  const handleCopySummary = async () => {
    if (!activeDataset || summaryData.rows.length === 0) return;

    const lines: string[] = [
      `TỔNG KẾT ĐĂNG KÝ TÍN CHỈ - ${activeDataset.dataset.name}`,
      `Phương án: ${activePlan?.name ?? 'Mặc định'}`,
      `Tổng: ${summaryData.rows.length} học phần | ${summaryData.totalCredits} tín chỉ | ${summaryData.attendanceDays} ngày học | ${summaryData.conflictCount} khoảng trùng lịch`,
      '------------------------------------------------------------',
    ];

    summaryData.rows.forEach((r, idx) => {
      const groupLabel = `${r.group.group}${r.group.subgroup ? '.' + r.group.subgroup : ''}`;
      lines.push(
        `${idx + 1}. [${r.subject.code}] ${r.subject.name} (${r.subject.credits} TC) - Nhóm ${groupLabel} | Lớp: ${r.group.className ?? '-'} | Phòng: ${r.group.roomText ?? '-'} | GV: ${r.teachers}`,
      );
    });

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast.success('Đã sao chép danh sách tổng kết vào clipboard.');
    } catch {
      toast.error('Không thể sao chép vào clipboard trên trình duyệt này.');
    }
  };

  const handleCopyPng = async () => {
    if (!activeDataset || summaryData.rows.length === 0) return;
    try {
      await copySummaryPngToClipboard({
        datasetName: activeDataset.dataset.name,
        semesterCode: activeDataset.dataset.semesterCode,
        planName: activePlan?.name ?? 'Mặc định',
        rows: summaryData.rows,
        totalCredits: summaryData.totalCredits,
        attendanceDays: summaryData.attendanceDays,
        totalStudyMinutes: summaryData.totalStudyMinutes,
        conflictCount: summaryData.conflictCount,
        totalConflictMinutes: summaryData.totalConflictMinutes,
      });
      toast.success('Đã copy ảnh PNG vào clipboard (RAM).');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể copy ảnh PNG vào clipboard.');
    }
  };

  const handleExportImage = () => {
    if (!activeDataset || summaryData.rows.length === 0) return;
    try {
      exportSummaryToSvg({
        datasetName: activeDataset.dataset.name,
        semesterCode: activeDataset.dataset.semesterCode,
        planName: activePlan?.name ?? 'Mặc định',
        rows: summaryData.rows,
        totalCredits: summaryData.totalCredits,
        attendanceDays: summaryData.attendanceDays,
        totalStudyMinutes: summaryData.totalStudyMinutes,
        conflictCount: summaryData.conflictCount,
        totalConflictMinutes: summaryData.totalConflictMinutes,
      });
      toast.success('Đã xuất ảnh tổng kết (.svg).');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xuất ảnh tổng kết.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tổng kết các học phần đã chọn"
      size="lg"
      footer={
        <>
          <Button
            variant="secondary"
            disabled={summaryData.rows.length === 0}
            onClick={() => void handleCopyPng()}
            data-testid="copy-summary-image-btn"
          >
            <Copy size={14} /> Copy ảnh (PNG)
          </Button>
          <Button
            variant="secondary"
            disabled={summaryData.rows.length === 0}
            onClick={handleExportImage}
            data-testid="export-summary-image-btn"
          >
            <ImageDown size={14} /> Xuất ảnh (SVG)
          </Button>
          <Button
            variant="secondary"
            disabled={summaryData.rows.length === 0}
            onClick={() => void handleCopySummary()}
            data-testid="copy-summary-btn"
          >
            <Copy size={14} /> Sao chép danh sách
          </Button>
          <Button variant="primary" onClick={onClose}>
            Đóng
          </Button>
        </>
      }
    >
      <div data-testid="selection-summary-modal">
        <div className={styles.metaBar}>
          <span>
            Dataset: <strong>{activeDataset?.dataset.name ?? '-'}</strong>
          </span>
          <span>
            Phương án: <strong>{activePlan?.name ?? '-'}</strong>
          </span>
        </div>

        <div className={styles.statsGrid}>
          <div className={styles.statBox}>
            <div className={styles.statLabel}>Số học phần</div>
            <div className={styles.statValue} data-testid="summary-subject-count">
              {summaryData.rows.length}
            </div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statLabel}>Tổng tín chỉ</div>
            <div className={styles.statValue} data-testid="summary-credits">
              {summaryData.totalCredits}
            </div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statLabel}>Số ngày học</div>
            <div className={styles.statValue}>{summaryData.attendanceDays}</div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statLabel}>Tổng giờ học</div>
            <div className={styles.statValue}>
              {formatDurationMinutes(summaryData.totalStudyMinutes)}
            </div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statLabel}>Trùng lịch</div>
            <div
              className={styles.statValue}
              style={{ color: summaryData.conflictCount > 0 ? '#EF4444' : '#16A34A' }}
            >
              {summaryData.conflictCount}
            </div>
          </div>
        </div>

        {summaryData.conflictCount > 0 ? (
          <div className={styles.conflictBanner}>
            <AlertTriangle size={16} />
            <span>
              Cảnh báo: Đang có {summaryData.conflictCount} khoảng thời gian trùng lịch (tổng{' '}
              {formatDurationMinutes(summaryData.totalConflictMinutes)}). Vui lòng kiểm tra lại các
              dòng đánh dấu đỏ trước khi đăng ký chính thức.
            </span>
          </div>
        ) : null}

        {summaryData.rows.length === 0 ? (
          <EmptyState
            title="Chưa chọn học phần nào"
            description="Tick chọn các nhóm học phần ở bảng bên dưới để xem tổng kết đăng ký tại đây."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table} data-testid="summary-courses-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Mã HP</th>
                  <th>Tên học phần</th>
                  <th>TC</th>
                  <th>Nhóm</th>
                  <th>Lớp</th>
                  <th>Phòng / Địa điểm</th>
                  <th>Giảng viên</th>
                  <th>Lịch học chi tiết</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {summaryData.rows.map((row, idx) => (
                  <tr key={row.group.id} data-testid={`summary-row-${row.group.id}`}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong>{row.subject.code}</strong>
                    </td>
                    <td>{row.subject.name}</td>
                    <td>{row.subject.credits}</td>
                    <td>
                      {row.group.group}
                      {row.group.subgroup ? `.${row.group.subgroup}` : ''}
                    </td>
                    <td>{row.group.className ?? '-'}</td>
                    <td>
                      <div>{row.group.roomText ?? '-'}</div>
                      {row.group.locationText ? (
                        <div style={{ fontSize: 11, color: '#64748B' }}>
                          {row.group.locationText}
                        </div>
                      ) : null}
                    </td>
                    <td>{row.teachers}</td>
                    <td>
                      {row.group.scheduleRules.map((rule) => {
                        const wd =
                          ISO_WEEKDAYS.find((w) => w.value === rule.weekday)?.fullLabel ??
                          `Thứ ${rule.weekday}`;
                        return (
                          <div key={rule.id} className={styles.ruleLine}>
                            {wd}, tiết {rule.periodStart}–{rule.periodEnd} (
                            {formatDisplayDate(rule.startDate)}→{formatDisplayDate(rule.endDate)})
                          </div>
                        );
                      })}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {row.isConflicting ? (
                          <Badge variant="danger">
                            <AlertTriangle size={11} /> Trùng lịch
                          </Badge>
                        ) : (
                          <Badge variant="success">
                            <CheckCircle2 size={11} /> Hợp lệ
                          </Badge>
                        )}
                        {row.isLocked ? (
                          <Badge variant="primary">
                            <Lock size={10} /> Đã khóa
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}
