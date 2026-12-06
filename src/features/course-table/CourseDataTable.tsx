import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronDown, ChevronRight, Lock, Unlock } from 'lucide-react';
import { clsx } from 'clsx';
import { ISO_WEEKDAYS } from '../../domain/constants/schedule.constants';
import {
  detectConflicts,
  evaluateCandidateGroupConflict,
} from '../../domain/engines/conflict.engine';
import type { CourseGroup, ScheduleOccurrence } from '../../domain/models';
import { Badge } from '../../shared/components';
import { includesVietnamese } from '../../shared/utils/vietnamese';
import { useSelectionStore } from '../../stores/selection.store';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import styles from './CourseTable.module.scss';
import {
  ColumnFilter,
  type ColumnFilterOption,
  type ColumnFilterValue,
} from './ColumnFilter';
import { CourseTableToolbar, type QuickStatusFilter } from './CourseTableToolbar';
import { ScheduleDetailRow } from './ScheduleDetailRow';

interface CourseRowData {
  group: CourseGroup;
  subjectName: string;
  credits: number;
  teachers: string;
  scheduleSummary: string;
  isSelected: boolean;
  isLocked: boolean;
  hasInternalSelfConflict: boolean;
  isSelectedConflicting: boolean;
  isCompatibleWithSelection: boolean;
}

function getColumnDisplayValue(row: CourseRowData, colId: string): string {
  switch (colId) {
    case 'conflictStatus':
      if (row.hasInternalSelfConflict) return 'Tự trùng';
      if (row.isSelected) return row.isSelectedConflicting ? 'Đang trùng' : 'Đã chọn';
      return row.isCompatibleWithSelection ? 'Tương thích' : 'Trùng lịch';
    case 'subjectCode':
      return row.group.subjectCode;
    case 'subjectName':
      return row.subjectName;
    case 'group':
      return row.group.group;
    case 'subgroup':
      return row.group.subgroup ?? '-';
    case 'credits':
      return String(row.credits);
    case 'className':
      return row.group.className ?? '-';
    case 'sourceG':
      return row.group.sourceG === null || row.group.sourceG === undefined
        ? '-'
        : String(row.group.sourceG);
    case 'sourceH':
      return row.group.sourceH === null || row.group.sourceH === undefined
        ? '-'
        : String(row.group.sourceH);
    case 'roomText':
      return row.group.roomText ?? '-';
    case 'locationText':
      return row.group.locationText ?? '-';
    case 'teachers':
      return row.teachers;
    case 'scheduleSummary':
      return row.scheduleSummary;
    default:
      return '';
  }
}

const FILTERABLE_COLUMN_IDS = [
  'conflictStatus',
  'subjectCode',
  'subjectName',
  'group',
  'subgroup',
  'credits',
  'className',
  'sourceG',
  'sourceH',
  'roomText',
  'locationText',
  'teachers',
  'scheduleSummary',
];

function summarizeGroupRules(group: CourseGroup): string {
  if (group.scheduleRules.length === 0) return '-';
  const parts = group.scheduleRules.slice(0, 2).map((r) => {
    const wd = ISO_WEEKDAYS.find((w) => w.value === r.weekday)?.shortLabel ?? r.weekday;
    return `T${wd} (${r.periodStart}-${r.periodEnd})`;
  });
  return group.scheduleRules.length > 2
    ? `${parts.join(', ')} +${group.scheduleRules.length - 2}`
    : parts.join(', ');
}

export function CourseDataTable() {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const normalizedMap = useWorkspaceStore((s) => s.normalizedMap);

  const selectionMap = useSelectionStore((s) => s.selectionMap);
  const lockedGroupIds = useSelectionStore((s) => s.lockedGroupIds);
  const toggleGroup = useSelectionStore((s) => s.toggleGroup);
  const toggleLockGroup = useSelectionStore((s) => s.toggleLockGroup);

  const tableConfig = useUiStore((s) => s.tableConfig);
  const updateTableConfig = useUiStore((s) => s.updateTableConfig);
  const setHoveredGroupId = useUiStore((s) => s.setHoveredGroupId);
  const highlightedGroupId = useUiStore((s) => s.highlightedGroupId);
  const setHighlightedGroupId = useUiStore((s) => s.setHighlightedGroupId);

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [quickFilter, setQuickFilter] = useState<QuickStatusFilter>('ALL');
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilterValue>>({});
  const [sorting, setSorting] = useState<SortingState>([]);
  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>({});
  const [collapsedSubjects, setCollapsedSubjects] = useState<Record<string, boolean>>({});

  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

  useEffect(() => {
    if (!highlightedGroupId) return;
    const tr = rowRefs.current.get(highlightedGroupId);
    if (tr) {
      tr.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    const timer = setTimeout(() => setHighlightedGroupId(null), 2500);
    return () => clearTimeout(timer);
  }, [highlightedGroupId, setHighlightedGroupId]);

  const selectedConflictSummary = useMemo(() => {
    const occs: ScheduleOccurrence[] = [];
    for (const gid of Object.values(selectionMap)) {
      const list = normalizedMap.get(gid)?.occurrences ?? [];
      for (const o of list) occs.push(o);
    }
    return detectConflicts(occs);
  }, [selectionMap, normalizedMap]);

  const allRows: CourseRowData[] = useMemo(() => {
    if (!activeDataset) return [];
    const subjMap = new Map(activeDataset.subjects.map((s) => [s.code, s]));
    const lockedSet = new Set(lockedGroupIds);

    return activeDataset.groups.map((group) => {
      const subj = subjMap.get(group.subjectCode);
      const isSelected = selectionMap[group.subjectCode] === group.id;
      const isLocked = lockedSet.has(group.id);
      const norm = normalizedMap.get(group.id);
      const evalRes = evaluateCandidateGroupConflict(
        group.id,
        group.subjectCode,
        selectionMap,
        normalizedMap,
      );

      const teachers = Array.from(
        new Set(
          group.scheduleRules
            .map((r) => r.teacher?.trim())
            .filter((t): t is string => Boolean(t)),
        ),
      ).join(', ');

      return {
        group,
        subjectName: subj?.name ?? group.subjectCode,
        credits: subj?.credits ?? 0,
        teachers: teachers || '-',
        scheduleSummary: summarizeGroupRules(group),
        isSelected,
        isLocked,
        hasInternalSelfConflict: norm?.hasInternalSelfConflict ?? false,
        isSelectedConflicting:
          isSelected && selectedConflictSummary.conflictingGroupIds.has(group.id),
        isCompatibleWithSelection: !evalRes.hasConflict && !(norm?.hasInternalSelfConflict ?? false),
      };
    });
  }, [activeDataset, selectionMap, lockedGroupIds, normalizedMap, selectedConflictSummary]);

  const columnOptionsMap = useMemo(() => {
    const result: Record<string, ColumnFilterOption[]> = {};
    for (const colId of FILTERABLE_COLUMN_IDS) {
      const counts = new Map<string, number>();
      for (const row of allRows) {
        const val = getColumnDisplayValue(row, colId);
        counts.set(val, (counts.get(val) ?? 0) + 1);
      }
      result[colId] = Array.from(counts.entries())
        .sort((a, b) => a[0].localeCompare(b[0], 'vi'))
        .map(([value, count]) => ({ value, count }));
    }
    return result;
  }, [allRows]);

  const activeColumnFilterEntries = useMemo(
    () =>
      Object.entries(columnFilters).filter(
        ([, val]) => val.text.trim().length > 0 || val.selectedValues.length > 0,
      ),
    [columnFilters],
  );

  const filteredRows = useMemo(() => {
    return allRows.filter((row) => {
      if (subjectFilter !== 'ALL' && row.group.subjectCode !== subjectFilter) return false;

      if (quickFilter === 'SELECTED' && !row.isSelected) return false;
      if (quickFilter === 'COMPATIBLE' && !row.isCompatibleWithSelection) return false;
      if (quickFilter === 'CONFLICTING') {
        const isConflicting = row.isSelected
          ? row.isSelectedConflicting
          : !row.isCompatibleWithSelection;
        if (!isConflicting) return false;
      }

      if (searchQuery.trim().length > 0) {
        const haystack = [
          row.group.subjectCode,
          row.subjectName,
          row.group.group,
          row.group.subgroup ?? '',
          row.group.className ?? '',
          row.group.roomText ?? '',
          row.group.locationText ?? '',
          row.teachers,
        ].join(' ');
        if (!includesVietnamese(haystack, searchQuery)) return false;
      }

      for (const [colId, filterVal] of activeColumnFilterEntries) {
        const cellText = getColumnDisplayValue(row, colId);
        if (
          filterVal.selectedValues.length > 0 &&
          !filterVal.selectedValues.includes(cellText)
        ) {
          return false;
        }
        if (filterVal.text.trim().length > 0 && !includesVietnamese(cellText, filterVal.text)) {
          return false;
        }
      }

      return true;
    });
  }, [allRows, subjectFilter, quickFilter, searchQuery, activeColumnFilterEntries]);

  const columns = useMemo<ColumnDef<CourseRowData>[]>(
    () => [
      {
        id: 'select',
        header: 'Chọn',
        size: 86,
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const expanded = Boolean(expandedRowIds[item.group.id]);
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                aria-label="Mở rộng chi tiết lịch"
                onClick={() =>
                  setExpandedRowIds((prev) => ({
                    ...prev,
                    [item.group.id]: !prev[item.group.id],
                  }))
                }
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 2 }}
                data-testid={`expand-row-${item.group.id}`}
              >
                {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
              <input
                type="checkbox"
                checked={item.isSelected}
                aria-label={`Chọn ${item.group.subjectCode} nhóm ${item.group.group}${item.group.subgroup ? '.' + item.group.subgroup : ''}`}
                data-testid={`select-group-${item.group.id}`}
                onChange={() => toggleGroup(item.group.id, item.group.subjectCode)}
              />
              <button
                type="button"
                title={item.isLocked ? 'Mở khóa nhóm' : 'Khóa nhóm này cho xếp lịch tự động'}
                aria-label={item.isLocked ? 'Mở khóa nhóm' : 'Khóa nhóm'}
                data-testid={`lock-group-${item.group.id}`}
                onClick={() => toggleLockGroup(item.group.id, item.group.subjectCode)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  padding: 2,
                  color: item.isLocked ? '#A52629' : '#94A3B8',
                }}
              >
                {item.isLocked ? <Lock size={12} /> : <Unlock size={12} />}
              </button>
            </div>
          );
        },
      },
      {
        id: 'conflictStatus',
        header: 'Trạng thái',
        size: 110,
        accessorFn: (r) =>
          r.isSelected
            ? r.isSelectedConflicting
              ? 'Trùng lịch'
              : 'Đã chọn'
            : r.isCompatibleWithSelection
              ? 'Tương thích'
              : 'Sẽ trùng',
        cell: ({ row }) => {
          const r = row.original;
          if (r.hasInternalSelfConflict) return <Badge variant="danger">Tự trùng</Badge>;
          if (r.isSelected) {
            return r.isSelectedConflicting ? (
              <Badge variant="danger">Đang trùng</Badge>
            ) : (
              <Badge variant="success">Đã chọn</Badge>
            );
          }
          return r.isCompatibleWithSelection ? (
            <Badge variant="neutral">Tương thích</Badge>
          ) : (
            <Badge variant="warning">Trùng lịch</Badge>
          );
        },
      },
      {
        id: 'subjectCode',
        header: 'Mã HP',
        size: 95,
        accessorFn: (r) => r.group.subjectCode,
        cell: ({ getValue }) => <strong>{String(getValue())}</strong>,
      },
      {
        id: 'subjectName',
        header: 'Tên học phần',
        size: 240,
        accessorFn: (r) => r.subjectName,
      },
      {
        id: 'group',
        header: 'Nhóm',
        size: 64,
        accessorFn: (r) => r.group.group,
      },
      {
        id: 'subgroup',
        header: 'Phân nhóm',
        size: 80,
        accessorFn: (r) => r.group.subgroup ?? '-',
      },
      {
        id: 'credits',
        header: 'TC',
        size: 52,
        accessorFn: (r) => r.credits,
      },
      {
        id: 'className',
        header: 'Lớp',
        size: 105,
        accessorFn: (r) => r.group.className ?? '-',
      },
      {
        id: 'sourceG',
        header: 'Cột G',
        size: 68,
        accessorFn: (r) => (r.group.sourceG === null || r.group.sourceG === undefined ? '-' : String(r.group.sourceG)),
      },
      {
        id: 'sourceH',
        header: 'Cột H',
        size: 68,
        accessorFn: (r) => (r.group.sourceH === null || r.group.sourceH === undefined ? '-' : String(r.group.sourceH)),
      },
      {
        id: 'roomText',
        header: 'Phòng học',
        size: 130,
        accessorFn: (r) => r.group.roomText ?? '-',
      },
      {
        id: 'locationText',
        header: 'Địa điểm',
        size: 140,
        accessorFn: (r) => r.group.locationText ?? '-',
      },
      {
        id: 'teachers',
        header: 'Giảng viên',
        size: 150,
        accessorFn: (r) => r.teachers,
      },
      {
        id: 'scheduleSummary',
        header: 'Lịch học',
        size: 190,
        accessorFn: (r) => r.scheduleSummary,
      },
    ],
    [expandedRowIds, toggleGroup, toggleLockGroup],
  );

  const table = useReactTable({
    data: filteredRows,
    columns,
    state: {
      sorting,
      columnVisibility: tableConfig.columnVisibility,
      columnPinning: tableConfig.columnPinning,
      columnOrder: tableConfig.columnOrder,
      columnSizing: tableConfig.columnSizing,
    },
    columnResizeMode: 'onChange',
    onSortingChange: setSorting,
    onColumnSizingChange: (updater) => {
      const next =
        typeof updater === 'function' ? updater(tableConfig.columnSizing) : updater;
      updateTableConfig({ columnSizing: next });
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const isHierarchical = tableConfig.displayMode === 'HIERARCHICAL';
  const rows = table.getRowModel().rows;

  // Group rows by subjectCode for HIERARCHICAL view
  const subjectGroups = useMemo(() => {
    if (!isHierarchical) return [];
    const map = new Map<string, typeof rows>();
    for (const r of rows) {
      const code = r.original.group.subjectCode;
      const arr = map.get(code);
      if (arr) arr.push(r);
      else map.set(code, [r]);
    }
    return Array.from(map.entries());
  }, [isHierarchical, rows]);

  if (!activeDataset) return null;

  const renderDataRow = (row: (typeof rows)[number]) => {
    const item = row.original;
    const isHighlighted = highlightedGroupId === item.group.id;
    const isExpanded = Boolean(expandedRowIds[item.group.id]);

    return (
      <Fragment key={row.id}>
        <tr
          ref={(el) => {
            if (el) rowRefs.current.set(item.group.id, el);
            else rowRefs.current.delete(item.group.id);
          }}
          className={clsx(
            styles.tr,
            item.isSelected && !item.isSelectedConflicting && styles.trSelected,
            item.isSelectedConflicting && styles.trConflict,
            isHighlighted && styles.trHighlighted,
          )}
          data-testid={`course-row-${item.group.id}`}
          onMouseEnter={() => setHoveredGroupId(item.group.id)}
          onMouseLeave={() => setHoveredGroupId(null)}
        >
          {row.getVisibleCells().map((cell) => {
            const pinned = cell.column.getIsPinned();
            const leftOffset = pinned === 'left' ? cell.column.getStart('left') : undefined;
            const rightOffset = pinned === 'right' ? cell.column.getAfter('right') : undefined;
            return (
              <td
                key={cell.id}
                className={clsx(
                  styles.td,
                  pinned && styles.tdPinned,
                  pinned === 'right' && styles.tdPinnedRight,
                )}
                style={{
                  width: cell.column.getSize(),
                  maxWidth: cell.column.getSize(),
                  left: leftOffset,
                  right: rightOffset,
                }}
                title={String(cell.getValue() ?? '')}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>
            );
          })}
        </tr>
        {isExpanded ? (
          <tr className={styles.detailRow}>
            <td colSpan={row.getVisibleCells().length} className={styles.detailCell}>
              <ScheduleDetailRow group={item.group} />
            </td>
          </tr>
        ) : null}
      </Fragment>
    );
  };

  return (
    <div className={styles.wrapper} data-testid="course-data-table">
      <CourseTableToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        subjectFilter={subjectFilter}
        onSubjectFilterChange={setSubjectFilter}
        quickFilter={quickFilter}
        onQuickFilterChange={setQuickFilter}
        activeColumnFilterCount={activeColumnFilterEntries.length}
        subjects={activeDataset.subjects}
        totalRows={allRows.length}
        filteredRows={filteredRows.length}
        onClearFilters={() => {
          setSearchQuery('');
          setSubjectFilter('ALL');
          setQuickFilter('ALL');
          setColumnFilters({});
        }}
      />

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead className={styles.thead}>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const pinned = header.column.getIsPinned();
                  const leftOffset = pinned === 'left' ? header.column.getStart('left') : undefined;
                  const rightOffset = pinned === 'right' ? header.column.getAfter('right') : undefined;
                  const colId = header.column.id;
                  const headerLabel =
                    typeof header.column.columnDef.header === 'string'
                      ? header.column.columnDef.header
                      : colId;
                  return (
                    <th
                      key={header.id}
                      data-col-id={colId}
                      className={clsx(
                        styles.th,
                        pinned && styles.thPinned,
                        pinned === 'right' && styles.thPinnedRight,
                      )}
                      style={{
                        width: header.getSize(),
                        left: leftOffset,
                        right: rightOffset,
                      }}
                    >
                      <div className={styles.thInner}>
                        {header.column.getCanSort() ? (
                          <button
                            type="button"
                            className={styles.sortBtn}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <ArrowUpDown size={11} />
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                        {colId !== 'select' ? (
                          <ColumnFilter
                            columnId={colId}
                            columnLabel={headerLabel}
                            options={columnOptionsMap[colId] ?? []}
                            value={columnFilters[colId]}
                            onChange={(nextVal) =>
                              setColumnFilters((prev) => {
                                const next = { ...prev };
                                if (!nextVal) delete next[colId];
                                else next[colId] = nextVal;
                                return next;
                              })
                            }
                          />
                        ) : null}
                      </div>
                      {header.column.getCanResize() ? (
                        <div
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          className={styles.resizer}
                        />
                      ) : null}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {!isHierarchical
              ? rows.map((row) => renderDataRow(row))
              : subjectGroups.map(([code, subRows]) => {
                  const first = subRows[0]?.original;
                  const collapsed = Boolean(collapsedSubjects[code]);
                  const selectedInSubject = selectionMap[code];
                  return (
                    <Fragment key={`subj-${code}`}>
                      <tr
                        className={styles.trSubjectHeader}
                        data-testid={`hierarchical-subject-${code}`}
                      >
                        <td colSpan={table.getVisibleLeafColumns().length} className={styles.td}>
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedSubjects((prev) => ({ ...prev, [code]: !prev[code] }))
                            }
                            style={{
                              border: 'none',
                              background: 'transparent',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontWeight: 700,
                            }}
                          >
                            {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                            <span>
                              {code} – {first?.subjectName} ({first?.credits} TC · {subRows.length}{' '}
                              nhóm)
                            </span>
                            {selectedInSubject ? (
                              <Badge variant="success">Đã chọn: {selectedInSubject}</Badge>
                            ) : null}
                          </button>
                        </td>
                      </tr>
                      {!collapsed ? subRows.map((row) => renderDataRow(row)) : null}
                    </Fragment>
                  );
                })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
