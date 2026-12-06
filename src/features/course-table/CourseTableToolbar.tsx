import { Search, XCircle } from 'lucide-react';
import { clsx } from 'clsx';
import type { Subject, TableDisplayMode } from '../../domain/models';
import { Button } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import { ColumnVisibilityMenu } from './ColumnVisibilityMenu';
import styles from './CourseTable.module.scss';

export type QuickStatusFilter = 'ALL' | 'SELECTED' | 'COMPATIBLE' | 'CONFLICTING';

interface CourseTableToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  subjectFilter: string;
  onSubjectFilterChange: (code: string) => void;
  quickFilter: QuickStatusFilter;
  onQuickFilterChange: (f: QuickStatusFilter) => void;
  activeColumnFilterCount: number;
  subjects: Subject[];
  totalRows: number;
  filteredRows: number;
  onClearFilters: () => void;
}

export function CourseTableToolbar({
  searchQuery,
  onSearchChange,
  subjectFilter,
  onSubjectFilterChange,
  quickFilter,
  onQuickFilterChange,
  activeColumnFilterCount,
  subjects,
  totalRows,
  filteredRows,
  onClearFilters,
}: CourseTableToolbarProps) {
  const tableConfig = useUiStore((s) => s.tableConfig);
  const updateTableConfig = useUiStore((s) => s.updateTableConfig);

  const setDisplayMode = (mode: TableDisplayMode) => {
    updateTableConfig({ displayMode: mode });
  };

  const hasFilters =
    searchQuery.trim().length > 0 ||
    subjectFilter !== 'ALL' ||
    quickFilter !== 'ALL' ||
    activeColumnFilterCount > 0;

  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarGroup}>
        <div className={styles.searchWrap}>
          <Search size={14} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm mã môn, tên môn, GV, phòng..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            data-testid="table-global-search"
          />
        </div>

        <select
          aria-label="Lọc theo học phần"
          className={styles.filterSelect}
          value={subjectFilter}
          onChange={(e) => onSubjectFilterChange(e.target.value)}
          data-testid="table-subject-filter"
        >
          <option value="ALL">Tất cả học phần ({subjects.length})</option>
          {subjects.map((s) => (
            <option key={s.code} value={s.code}>
              {s.code} – {s.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={clsx(styles.filterChip, quickFilter === 'SELECTED' && styles.filterChipActive)}
          onClick={() => onQuickFilterChange(quickFilter === 'SELECTED' ? 'ALL' : 'SELECTED')}
          data-testid="filter-selected-only"
        >
          Đã chọn
        </button>
        <button
          type="button"
          className={clsx(
            styles.filterChip,
            quickFilter === 'COMPATIBLE' && styles.filterChipActive,
          )}
          onClick={() => onQuickFilterChange(quickFilter === 'COMPATIBLE' ? 'ALL' : 'COMPATIBLE')}
          data-testid="filter-compatible-only"
        >
          Tương thích
        </button>
        <button
          type="button"
          className={clsx(
            styles.filterChip,
            quickFilter === 'CONFLICTING' && styles.filterChipActive,
          )}
          onClick={() =>
            onQuickFilterChange(quickFilter === 'CONFLICTING' ? 'ALL' : 'CONFLICTING')
          }
          data-testid="filter-conflicting-only"
        >
          Bị trùng
        </button>

        {hasFilters ? (
          <Button size="sm" variant="ghost" onClick={onClearFilters} data-testid="clear-filters-btn">
            <XCircle size={13} /> Xóa bộ lọc
          </Button>
        ) : null}
      </div>

      <div className={styles.toolbarGroup}>
        <span style={{ fontSize: 11, color: '#64748B' }}>
          Hiển thị {filteredRows}/{totalRows} nhóm
        </span>

        <div className={styles.modeGroup} role="group" aria-label="Chế độ hiển thị bảng">
          <button
            type="button"
            className={clsx(
              styles.modeBtn,
              tableConfig.displayMode === 'FLAT' && styles.modeActive,
            )}
            onClick={() => setDisplayMode('FLAT')}
            data-testid="table-mode-FLAT"
          >
            Bảng phẳng
          </button>
          <button
            type="button"
            className={clsx(
              styles.modeBtn,
              tableConfig.displayMode === 'HIERARCHICAL' && styles.modeActive,
            )}
            onClick={() => setDisplayMode('HIERARCHICAL')}
            data-testid="table-mode-HIERARCHICAL"
          >
            Theo học phần
          </button>
        </div>

        <ColumnVisibilityMenu />
      </div>
    </div>
  );
}
