import {
  DEFAULT_RANKING_PREFERENCES,
  DEFAULT_TIME_SEPARATOR_HOURS,
} from '../../domain/constants/schedule.constants';
import type {
  CalendarLayoutMode,
  RankingPreferences,
  TableConfig,
  WorkspaceSettings,
} from '../../domain/models';
import { db } from '../database';

export const DEFAULT_TABLE_CONFIG: TableConfig = {
  version: 2,
  displayMode: 'FLAT',
  columnVisibility: {},
  columnPinning: {
    left: ['subjectCode', 'subjectName'],
    right: ['select'],
  },
  columnOrder: [
    'subjectCode',
    'subjectName',
    'conflictStatus',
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
    'select',
  ],
  columnSizing: {},
};

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  activeDatasetId: null,
  activePlanId: null,
  activePeriodProfileId: null,
  calendarLayoutMode: 'DOUBLE_ROW',
  timeSeparatorHours: [...DEFAULT_TIME_SEPARATOR_HOURS],
  splitRatio: 0.48,
  zoomLevel: 1,
  tableConfig: DEFAULT_TABLE_CONFIG,
};

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const record = await db.appSettings.get(key);
  if (!record || record.value === undefined) return fallback;
  return record.value as T;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await db.appSettings.put({ key, value });
}

export async function loadWorkspaceSettings(): Promise<WorkspaceSettings> {
  const [
    activeDatasetId,
    activePlanId,
    activePeriodProfileId,
    calendarLayoutMode,
    timeSeparatorHours,
    splitRatio,
    zoomLevel,
    tableConfig,
  ] = await Promise.all([
    getSetting<string | null>('activeDatasetId', DEFAULT_WORKSPACE_SETTINGS.activeDatasetId),
    getSetting<string | null>('activePlanId', DEFAULT_WORKSPACE_SETTINGS.activePlanId),
    getSetting<string | null>(
      'activePeriodProfileId',
      DEFAULT_WORKSPACE_SETTINGS.activePeriodProfileId,
    ),
    getSetting<CalendarLayoutMode>(
      'calendarLayoutMode',
      DEFAULT_WORKSPACE_SETTINGS.calendarLayoutMode,
    ),
    getSetting<number[]>('timeSeparatorHours', DEFAULT_WORKSPACE_SETTINGS.timeSeparatorHours),
    getSetting<number>('splitRatio', DEFAULT_WORKSPACE_SETTINGS.splitRatio),
    getSetting<number>('zoomLevel', DEFAULT_WORKSPACE_SETTINGS.zoomLevel),
    getSetting<TableConfig>('tableConfig', DEFAULT_TABLE_CONFIG),
  ]);

  const migratedTableConfig: TableConfig =
    tableConfig && tableConfig.version === 2
      ? tableConfig
      : {
          ...DEFAULT_TABLE_CONFIG,
          displayMode: tableConfig?.displayMode ?? DEFAULT_TABLE_CONFIG.displayMode,
        };

  return {
    activeDatasetId,
    activePlanId,
    activePeriodProfileId,
    calendarLayoutMode,
    timeSeparatorHours,
    splitRatio,
    zoomLevel,
    tableConfig: migratedTableConfig,
  };
}

export async function getDatasetPreferences(datasetId: string): Promise<RankingPreferences> {
  const stored = await db.preferences.get(datasetId);
  if (!stored) {
    return {
      ...DEFAULT_RANKING_PREFERENCES,
      weights: { ...DEFAULT_RANKING_PREFERENCES.weights },
      preferredTeachers: [],
    };
  }
  return stored.rankingPreferences;
}

export async function saveDatasetPreferences(
  datasetId: string,
  rankingPreferences: RankingPreferences,
): Promise<void> {
  await db.preferences.put({
    datasetId,
    rankingPreferences,
    updatedAt: new Date().toISOString(),
  });
}
