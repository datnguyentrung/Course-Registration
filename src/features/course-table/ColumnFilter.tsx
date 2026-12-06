import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Filter } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../../shared/components';
import { includesVietnamese } from '../../shared/utils/vietnamese';
import styles from './CourseTable.module.scss';

export interface ColumnFilterValue {
  text: string;
  selectedValues: string[];
}

export interface ColumnFilterOption {
  value: string;
  count: number;
}

interface ColumnFilterProps {
  columnId: string;
  columnLabel: string;
  options: ColumnFilterOption[];
  value: ColumnFilterValue | undefined;
  onChange: (next: ColumnFilterValue | undefined) => void;
}

export function ColumnFilter({
  columnId,
  columnLabel,
  options,
  value,
  onChange,
}: ColumnFilterProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const isActive = Boolean(
    value && (value.text.trim().length > 0 || value.selectedValues.length > 0),
  );

  const searchText = value?.text ?? '';
  const selectedSet = useMemo(() => new Set(value?.selectedValues ?? []), [value?.selectedValues]);

  const visibleOptions = useMemo(() => {
    if (!searchText.trim()) return options;
    return options.filter((o) => includesVietnamese(o.value, searchText));
  }, [options, searchText]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        btnRef.current &&
        !btnRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const popWidth = 240;
      const left = Math.max(8, Math.min(window.innerWidth - popWidth - 8, rect.left));
      const top = Math.min(window.innerHeight - 320, rect.bottom + 4);
      setPos({ top, left });
    }
    setOpen(true);
  };

  const updateFilter = (nextText: string, nextSelected: string[]) => {
    if (!nextText.trim() && nextSelected.length === 0) {
      onChange(undefined);
    } else {
      onChange({ text: nextText, selectedValues: nextSelected });
    }
  };

  const toggleOption = (optVal: string) => {
    const next = new Set(selectedSet);
    if (next.has(optVal)) next.delete(optVal);
    else next.add(optVal);
    updateFilter(searchText, Array.from(next));
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={clsx(styles.colFilterBtn, isActive && styles.colFilterBtnActive)}
        onClick={toggleOpen}
        title={`Lọc cột ${columnLabel}`}
        aria-label={`Lọc cột ${columnLabel}`}
        data-testid={`column-filter-btn-${columnId}`}
      >
        <Filter size={11} />
      </button>

      {open
        ? createPortal(
            <div
              ref={popoverRef}
              className={styles.colFilterPopover}
              style={{ top: pos.top, left: pos.left }}
              data-testid={`column-filter-popover-${columnId}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.colFilterHeader}>
                <span>Lọc: {columnLabel}</span>
                {isActive ? (
                  <span style={{ color: '#A52629', fontWeight: 600 }}>Đang lọc</span>
                ) : null}
              </div>

              <input
                type="text"
                className={styles.colFilterSearch}
                placeholder="Lọc theo từ khóa..."
                value={searchText}
                onChange={(e) => updateFilter(e.target.value, Array.from(selectedSet))}
                data-testid={`column-filter-search-${columnId}`}
                autoFocus
              />

              <div className={styles.colFilterList}>
                {visibleOptions.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#94A3B8', padding: '6px 4px' }}>
                    Không có giá trị phù hợp
                  </div>
                ) : (
                  visibleOptions.map((opt) => (
                    <label
                      key={opt.value}
                      className={styles.colFilterOption}
                      data-testid={`column-filter-opt-${columnId}-${opt.value}`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedSet.has(opt.value)}
                        onChange={() => toggleOption(opt.value)}
                      />
                      <span className={styles.colFilterOptionLabel} title={opt.value}>
                        {opt.value}
                      </span>
                      <span className={styles.colFilterOptionCount}>({opt.count})</span>
                    </label>
                  ))
                )}
              </div>

              <div className={styles.colFilterFooter}>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    updateFilter(
                      searchText,
                      visibleOptions.map((o) => o.value),
                    )
                  }
                >
                  Chọn tất cả
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    onChange(undefined);
                    setOpen(false);
                  }}
                  data-testid={`column-filter-clear-${columnId}`}
                >
                  Xóa lọc
                </Button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
