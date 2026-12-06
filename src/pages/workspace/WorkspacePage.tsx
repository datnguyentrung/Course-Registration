import { useEffect } from 'react';
import { Upload } from 'lucide-react';
import { AutoScheduleDrawer } from '../../features/auto-scheduling/AutoScheduleDrawer';
import { CourseDataTable } from '../../features/course-table/CourseDataTable';
import { SemesterGrid } from '../../features/schedule-grid/SemesterGrid';
import { Button, EmptyState } from '../../shared/components';
import { useSelectionStore } from '../../stores/selection.store';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import { PlanToolbar } from './PlanToolbar';
import { ResizablePanel } from './ResizablePanel';
import styles from './WorkspacePage.module.scss';

export function WorkspacePage() {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const setImportDialogOpen = useUiStore((s) => s.setImportDialogOpen);
  const undo = useSelectionStore((s) => s.undo);
  const redo = useSelectionStore((s) => s.redo);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  if (!activeDataset) {
    return (
      <div className={styles.workspace}>
        <EmptyState
          title="Chưa có Dataset học kỳ nào"
          description="Import file .dataset.json để xem lịch toàn học kỳ, chọn nhóm học phần và tự động xếp lịch."
          actions={
            <Button
              variant="primary"
              onClick={() => setImportDialogOpen(true)}
              data-testid="empty-workspace-import-btn"
            >
              <Upload size={15} /> Import Dataset (.dataset.json)
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.workspace}>
      <PlanToolbar />
      <ResizablePanel top={<SemesterGrid />} bottom={<CourseDataTable />} />
      <AutoScheduleDrawer />
    </div>
  );
}
