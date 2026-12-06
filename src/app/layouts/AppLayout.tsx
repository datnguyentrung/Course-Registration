import { Outlet } from 'react-router-dom';
import { ImportDatasetDialog } from '../../features/dataset-import/ImportDatasetDialog';
import { ErrorState, LoadingState } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import { AppHeader } from './AppHeader';
import styles from './AppLayout.module.scss';

export function AppLayout() {
  const loading = useWorkspaceStore((s) => s.loading);
  const error = useWorkspaceStore((s) => s.error);
  const bootstrap = useWorkspaceStore((s) => s.bootstrap);
  const importDialogOpen = useUiStore((s) => s.importDialogOpen);
  const setImportDialogOpen = useUiStore((s) => s.setImportDialogOpen);

  return (
    <div className={styles.shell}>
      <AppHeader />
      <main className={styles.main}>
        {loading ? (
          <LoadingState message="Đang khôi phục dữ liệu từ IndexedDB..." />
        ) : error ? (
          <ErrorState
            title="Không thể khởi tạo cơ sở dữ liệu"
            description={error}
            actions={
              <button type="button" onClick={() => void bootstrap()}>
                Thử lại
              </button>
            }
          />
        ) : (
          <Outlet />
        )}
      </main>
      <ImportDatasetDialog
        open={importDialogOpen}
        onClose={() => setImportDialogOpen(false)}
      />
    </div>
  );
}
