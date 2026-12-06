import { useState } from 'react';
import { Check, Edit3, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDisplayDate } from '../../domain/engines/date.utils';
import { Badge, Button, EmptyState } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import styles from './DatasetTable.module.scss';

export function DatasetTable() {
  const datasets = useWorkspaceStore((s) => s.datasets);
  const activeDatasetId = useWorkspaceStore((s) => s.activeDataset?.dataset.id ?? null);
  const switchDataset = useWorkspaceStore((s) => s.switchDataset);
  const renameDatasetById = useWorkspaceStore((s) => s.renameDatasetById);
  const deleteDatasetById = useWorkspaceStore((s) => s.deleteDatasetById);
  const setImportDialogOpen = useUiStore((s) => s.setImportDialogOpen);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  if (datasets.length === 0) {
    return (
      <EmptyState
        title="Chưa có Dataset nào"
        description="Import file .dataset.json để bắt đầu lập kế hoạch đăng ký tín chỉ."
        actions={
          <Button variant="primary" onClick={() => setImportDialogOpen(true)}>
            Import Dataset
          </Button>
        }
      />
    );
  }

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table} data-testid="datasets-table">
        <thead>
          <tr>
            <th>Tên Dataset</th>
            <th>Mã học kỳ</th>
            <th>Khoảng thời gian</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {datasets.map((d) => {
            const isActive = d.id === activeDatasetId;
            const isEditing = editingId === d.id;
            return (
              <tr key={d.id} data-testid={`dataset-row-${d.id}`}>
                <td>
                  {isEditing ? (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        className={styles.renameInput}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            void renameDatasetById(d.id, editValue).then(() => {
                              setEditingId(null);
                              toast.success('Đã đổi tên Dataset.');
                            });
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        autoFocus
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          void renameDatasetById(d.id, editValue).then(() => {
                            setEditingId(null);
                            toast.success('Đã đổi tên Dataset.');
                          })
                        }
                      >
                        <Check size={13} />
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontWeight: 600 }}>{d.name}</div>
                      <div style={{ fontSize: 11, color: '#64748B' }}>ID: {d.id}</div>
                    </div>
                  )}
                </td>
                <td>{d.semesterCode}</td>
                <td>
                  {formatDisplayDate(d.startDate)} – {formatDisplayDate(d.endDate)}
                </td>
                <td>
                  {isActive ? (
                    <Badge variant="success">Đang hoạt động</Badge>
                  ) : (
                    <Badge variant="neutral">Không hoạt động</Badge>
                  )}
                </td>
                <td>
                  <div className={styles.actions}>
                    {!isActive ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void switchDataset(d.id)}
                      >
                        Kích hoạt
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Đổi tên Dataset"
                      onClick={() => {
                        setEditingId(d.id);
                        setEditValue(d.name);
                      }}
                    >
                      <Edit3 size={14} />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Xóa Dataset"
                      data-testid={`delete-dataset-${d.id}`}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Xóa Dataset "${d.name}" sẽ xóa toàn bộ học phần, nhóm và phương án liên quan. Tiếp tục?`,
                          )
                        ) {
                          void deleteDatasetById(d.id).then(() =>
                            toast.success(`Đã xóa Dataset "${d.name}".`),
                          );
                        }
                      }}
                    >
                      <Trash2 size={14} color="#EF4444" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
