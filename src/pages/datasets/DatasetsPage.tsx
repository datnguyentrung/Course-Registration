import { Upload } from 'lucide-react';
import { DatasetTable } from '../../features/dataset-management/DatasetTable';
import { Button } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import styles from './DatasetsPage.module.scss';

export function DatasetsPage() {
  const setImportDialogOpen = useUiStore((s) => s.setImportDialogOpen);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Quản lý Dataset học kỳ</h1>
          <p className={styles.subtitle}>
            Import, chuyển đổi, đổi tên hoặc xóa các bộ dữ liệu đăng ký tín chỉ (.dataset.json).
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setImportDialogOpen(true)}
          data-testid="open-import-dialog-btn"
        >
          <Upload size={15} /> Import Dataset
        </Button>
      </div>
      <DatasetTable />
    </div>
  );
}
