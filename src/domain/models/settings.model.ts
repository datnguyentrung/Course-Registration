export type CalendarLayoutMode = 'SINGLE_ROW' | 'DOUBLE_ROW' | 'AUTO_WRAP';

export type TableDisplayMode = 'FLAT' | 'HIERARCHICAL';

export interface TableConfig {
  version?: number;
  displayMode: TableDisplayMode;
  columnVisibility: Record<string, boolean>;
  columnPinning: {
    left?: string[];
    right?: string[];
  };
  columnOrder: string[];
  columnSizing: Record<string, number>;
}

export interface WorkspaceSettings {
  activeDatasetId: string | null;
  activePlanId: string | null;
  activePeriodProfileId: string | null;
  calendarLayoutMode: CalendarLayoutMode;
  timeSeparatorHours: number[];
  splitRatio: number;
  zoomLevel: number;
  tableConfig: TableConfig;
}
