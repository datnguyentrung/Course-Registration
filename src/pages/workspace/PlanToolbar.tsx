import { useMemo, useState } from 'react';
import { ClipboardList, Redo2, Sparkles, Undo2 } from 'lucide-react';
import { detectConflicts } from '../../domain/engines/conflict.engine';
import { computeScheduleMetrics } from '../../domain/engines/ranking.engine';
import type { ScheduleOccurrence } from '../../domain/models';
import { ConflictSummary } from '../../features/conflict-detection/ConflictSummary';
import { SelectionSummaryModal } from '../../features/course-selection/SelectionSummaryModal';
import { DatasetSelector } from '../../features/dataset-management/DatasetSelector';
import { PlanSelector } from '../../features/plan-management/PlanSelector';
import { Button } from '../../shared/components';
import { useSelectionStore } from '../../stores/selection.store';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import styles from './WorkspacePage.module.scss';

export function PlanToolbar() {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const normalizedMap = useWorkspaceStore((s) => s.normalizedMap);
  const rankingPreferences = useWorkspaceStore((s) => s.rankingPreferences);

  const selectionMap = useSelectionStore((s) => s.selectionMap);
  const canUndo = useSelectionStore((s) => s.past.length > 0);
  const canRedo = useSelectionStore((s) => s.future.length > 0);
  const undo = useSelectionStore((s) => s.undo);
  const redo = useSelectionStore((s) => s.redo);

  const setAutoScheduleDrawerOpen = useUiStore((s) => s.setAutoScheduleDrawerOpen);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const stats = useMemo(() => {
    if (!activeDataset) {
      return {
        subjectCount: 0,
        totalCredits: 0,
        attendanceDays: 0,
        conflicts: detectConflicts([]),
      };
    }

    const subjMap = new Map(activeDataset.subjects.map((s) => [s.code, s]));
    const selectedSubjectCodes = Object.keys(selectionMap);
    let totalCredits = 0;
    for (const code of selectedSubjectCodes) {
      totalCredits += subjMap.get(code)?.credits ?? 0;
    }

    const occs: ScheduleOccurrence[] = [];
    for (const gid of Object.values(selectionMap)) {
      const list = normalizedMap.get(gid)?.occurrences ?? [];
      for (const o of list) occs.push(o);
    }

    const metrics = computeScheduleMetrics(occs, rankingPreferences);
    const conflicts = detectConflicts(occs);

    return {
      subjectCount: selectedSubjectCodes.length,
      totalCredits,
      attendanceDays: metrics.attendanceDays,
      conflicts,
    };
  }, [activeDataset, selectionMap, normalizedMap, rankingPreferences]);

  return (
    <div className={styles.planToolbar} data-testid="plan-toolbar">
      <div className={styles.toolbarSection}>
        <DatasetSelector />
        <PlanSelector />
      </div>

      <div className={styles.statsGroup}>
        <span className={styles.statItem} data-testid="stat-subjects">
          Học phần: <strong>{stats.subjectCount}</strong>
        </span>
        <span className={styles.statItem} data-testid="stat-credits">
          Tín chỉ: <strong>{stats.totalCredits}</strong>
        </span>
        <span className={styles.statItem} data-testid="stat-days">
          Ngày học: <strong>{stats.attendanceDays}</strong>
        </span>
        <ConflictSummary conflictSummary={stats.conflicts} />
      </div>

      <div className={styles.toolbarSection}>
        <Button
          size="sm"
          variant="secondary"
          disabled={!canUndo}
          onClick={undo}
          title="Hoàn tác (Ctrl+Z)"
          data-testid="undo-btn"
        >
          <Undo2 size={14} />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={!canRedo}
          onClick={redo}
          title="Làm lại (Ctrl+Y)"
          data-testid="redo-btn"
        >
          <Redo2 size={14} />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={!activeDataset}
          onClick={() => setSummaryOpen(true)}
          data-testid="open-summary-modal-btn"
        >
          <ClipboardList size={14} /> Tổng kết
        </Button>
        <Button
          size="sm"
          variant="primary"
          disabled={!activeDataset}
          onClick={() => setAutoScheduleDrawerOpen(true)}
          data-testid="open-auto-schedule-btn"
        >
          <Sparkles size={14} /> Tự động xếp lịch
        </Button>
      </div>
      <SelectionSummaryModal open={summaryOpen} onClose={() => setSummaryOpen(false)} />
    </div>
  );
}
