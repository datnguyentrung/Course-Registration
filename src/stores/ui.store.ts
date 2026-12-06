import { create } from 'zustand';
import {
  DEFAULT_TABLE_CONFIG,
  DEFAULT_WORKSPACE_SETTINGS,
  setSetting,
} from '../database/repositories/settings.repository';
import type { CalendarLayoutMode, TableConfig, WorkspaceSettings } from '../domain/models';

interface UiState {
  hoveredGroupId: string | null;
  highlightedGroupId: string | null;
  previewCandidateGroupIds: string[] | null;
  calendarLayoutMode: CalendarLayoutMode;
  zoomLevel: number;
  splitRatio: number;
  timeSeparatorHours: number[];
  tableConfig: TableConfig;
  autoScheduleDrawerOpen: boolean;
  importDialogOpen: boolean;

  hydrateSettings: (settings: WorkspaceSettings) => void;
  setHoveredGroupId: (groupId: string | null) => void;
  setHighlightedGroupId: (groupId: string | null) => void;
  setPreviewCandidateGroupIds: (groupIds: string[] | null) => void;
  setCalendarLayoutMode: (mode: CalendarLayoutMode) => void;
  setZoomLevel: (zoom: number) => void;
  setSplitRatio: (ratio: number) => void;
  setTimeSeparatorHours: (hours: number[]) => void;
  updateTableConfig: (partial: Partial<TableConfig>) => void;
  resetTableConfig: () => void;
  setAutoScheduleDrawerOpen: (open: boolean) => void;
  setImportDialogOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  hoveredGroupId: null,
  highlightedGroupId: null,
  previewCandidateGroupIds: null,
  calendarLayoutMode: DEFAULT_WORKSPACE_SETTINGS.calendarLayoutMode,
  zoomLevel: DEFAULT_WORKSPACE_SETTINGS.zoomLevel,
  splitRatio: DEFAULT_WORKSPACE_SETTINGS.splitRatio,
  timeSeparatorHours: [...DEFAULT_WORKSPACE_SETTINGS.timeSeparatorHours],
  tableConfig: { ...DEFAULT_TABLE_CONFIG },
  autoScheduleDrawerOpen: false,
  importDialogOpen: false,

  hydrateSettings: (settings) => {
    set({
      calendarLayoutMode: settings.calendarLayoutMode,
      zoomLevel: settings.zoomLevel,
      splitRatio: settings.splitRatio,
      timeSeparatorHours: [...settings.timeSeparatorHours],
      tableConfig: { ...DEFAULT_TABLE_CONFIG, ...settings.tableConfig },
    });
  },

  setHoveredGroupId: (groupId) => set({ hoveredGroupId: groupId }),
  setHighlightedGroupId: (groupId) => set({ highlightedGroupId: groupId }),
  setPreviewCandidateGroupIds: (groupIds) => set({ previewCandidateGroupIds: groupIds }),

  setCalendarLayoutMode: (mode) => {
    set({ calendarLayoutMode: mode });
    void setSetting('calendarLayoutMode', mode);
  },

  setZoomLevel: (zoom) => {
    const clamped = Math.max(0.6, Math.min(1.8, Math.round(zoom * 100) / 100));
    set({ zoomLevel: clamped });
    void setSetting('zoomLevel', clamped);
  },

  setSplitRatio: (ratio) => {
    const clamped = Math.max(0.2, Math.min(0.8, ratio));
    set({ splitRatio: clamped });
    void setSetting('splitRatio', clamped);
  },

  setTimeSeparatorHours: (hours) => {
    const clean = Array.from(new Set(hours))
      .filter((h) => Number.isInteger(h) && h >= 7 && h <= 23)
      .sort((a, b) => a - b);
    set({ timeSeparatorHours: clean });
    void setSetting('timeSeparatorHours', clean);
  },

  updateTableConfig: (partial) => {
    const next = { ...get().tableConfig, ...partial };
    set({ tableConfig: next });
    void setSetting('tableConfig', next);
  },

  resetTableConfig: () => {
    const fresh = { ...DEFAULT_TABLE_CONFIG };
    set({ tableConfig: fresh });
    void setSetting('tableConfig', fresh);
  },

  setAutoScheduleDrawerOpen: (open) => set({ autoScheduleDrawerOpen: open }),
  setImportDialogOpen: (open) => set({ importDialogOpen: open }),
}));
