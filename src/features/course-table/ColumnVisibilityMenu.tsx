import { useState } from 'react';
import { ArrowLeft, ArrowRight, Columns3, GripVertical, RotateCcw } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import styles from './CourseTable.module.scss';

const COLUMN_LABELS: Record<string, string> = {
  select: 'Chọn / Khóa',
  conflictStatus: 'Trạng thái',
  subjectCode: 'Mã học phần',
  subjectName: 'Tên học phần',
  group: 'Nhóm',
  subgroup: 'Phân nhóm',
  credits: 'Số tín chỉ',
  className: 'Lớp',
  sourceG: 'Cột G',
  sourceH: 'Cột H',
  roomText: 'Phòng học',
  locationText: 'Địa điểm',
  teachers: 'Giảng viên',
  scheduleSummary: 'Lịch học',
};

/**
 * Updates `columnOrder` and synchronizes `columnPinning` so that TanStack Table's
 * pinned-column grouping never overrides the user's chosen order.
 */
function syncPinningWithOrder(
  nextOrder: string[],
  currentPinning: { left?: string[]; right?: string[] },
): { left: string[]; right: string[] } {
  const leftSet = new Set(currentPinning.left ?? []);
  const rightSet = new Set(currentPinning.right ?? []);

  const nextLeft: string[] = [];
  for (const colId of nextOrder) {
    if (leftSet.has(colId)) nextLeft.push(colId);
    else break;
  }

  const nextRightReversed: string[] = [];
  for (let i = nextOrder.length - 1; i >= 0; i--) {
    const colId = nextOrder[i];
    if (rightSet.has(colId) && !nextLeft.includes(colId)) {
      nextRightReversed.push(colId);
    } else {
      break;
    }
  }

  return {
    left: nextLeft,
    right: nextRightReversed.reverse(),
  };
}

export function ColumnVisibilityMenu() {
  const [open, setOpen] = useState(false);
  const [draggedColId, setDraggedColId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);

  const tableConfig = useUiStore((s) => s.tableConfig);
  const updateTableConfig = useUiStore((s) => s.updateTableConfig);
  const resetTableConfig = useUiStore((s) => s.resetTableConfig);

  const applyOrder = (nextOrder: string[]) => {
    const nextPinning = syncPinningWithOrder(nextOrder, tableConfig.columnPinning);
    updateTableConfig({
      columnOrder: nextOrder,
      columnPinning: nextPinning,
    });
  };

  const moveColumn = (colId: string, dir: -1 | 1) => {
    const order = [...tableConfig.columnOrder];
    const idx = order.indexOf(colId);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    [order[idx], order[target]] = [order[target], order[idx]];
    applyOrder(order);
  };

  const handleDropOn = (targetColId: string) => {
    if (!draggedColId || draggedColId === targetColId) {
      setDraggedColId(null);
      setDragOverColId(null);
      return;
    }
    const order = [...tableConfig.columnOrder];
    const fromIdx = order.indexOf(draggedColId);
    const toIdx = order.indexOf(targetColId);
    if (fromIdx < 0 || toIdx < 0) return;

    const [moved] = order.splice(fromIdx, 1);
    order.splice(toIdx, 0, moved);
    applyOrder(order);
    setDraggedColId(null);
    setDragOverColId(null);
  };

  return (
    <div className={styles.menuAnchor}>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen((v) => !v)}
        data-testid="column-visibility-btn"
      >
        <Columns3 size={13} /> Cột hiển thị
      </Button>
      {open ? (
        <div className={styles.popoverMenu} data-testid="column-visibility-menu">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 6,
              borderBottom: '1px solid #E2E8F0',
              marginBottom: 4,
            }}
          >
            <strong style={{ fontSize: 12 }}>Ẩn/hiện & thứ tự cột</strong>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => resetTableConfig()}
              title="Khôi phục mặc định"
            >
              <RotateCcw size={12} /> Mặc định
            </Button>
          </div>
          {tableConfig.columnOrder.map((colId, idx) => {
            const visible = tableConfig.columnVisibility[colId] !== false;
            return (
              <div
                key={colId}
                draggable
                onDragStart={(e) => {
                  setDraggedColId(colId);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', colId);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverColId !== colId) setDragOverColId(colId);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOn(colId);
                }}
                onDragEnd={() => {
                  setDraggedColId(null);
                  setDragOverColId(null);
                }}
                className={clsx(
                  styles.menuRow,
                  draggedColId === colId && styles.menuRowDragging,
                  dragOverColId === colId && draggedColId !== colId && styles.menuRowDragOver,
                )}
                data-testid={`col-menu-row-${colId}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <GripVertical size={13} className={styles.dragHandle} />
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={visible}
                      disabled={colId === 'select'}
                      onChange={(e) =>
                        updateTableConfig({
                          columnVisibility: {
                            ...tableConfig.columnVisibility,
                            [colId]: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>{COLUMN_LABELS[colId] ?? colId}</span>
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 2 }}>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveColumn(colId, -1)}
                    aria-label={`Di chuyển ${colId} sang trái`}
                    data-testid={`col-move-left-${colId}`}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
                  >
                    <ArrowLeft size={12} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === tableConfig.columnOrder.length - 1}
                    onClick={() => moveColumn(colId, 1)}
                    aria-label={`Di chuyển ${colId} sang phải`}
                    data-testid={`col-move-right-${colId}`}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
                  >
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
