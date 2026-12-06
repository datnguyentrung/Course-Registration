import { create } from 'zustand';
import { mapDatabaseError } from '../database/database';
import {
  deleteDataset as repoDeleteDataset,
  getDatasetBundle,
  listDatasets,
  renameDataset as repoRenameDataset,
} from '../database/repositories/dataset.repository';
import {
  deletePeriodProfile as repoDeletePeriodProfile,
  listPeriodProfiles,
  savePeriodProfile as repoSavePeriodProfile,
} from '../database/repositories/period-profile.repository';
import {
  createPlan,
  deletePlan as repoDeletePlan,
  duplicatePlan,
  flushPlanWrites,
  listPlansByDataset,
  renamePlan as repoRenamePlan,
  savePlanSelectionQueued,
} from '../database/repositories/plan.repository';
import {
  getDatasetPreferences,
  loadWorkspaceSettings,
  saveDatasetPreferences,
  setSetting,
} from '../database/repositories/settings.repository';
import { DEFAULT_RANKING_PREFERENCES } from '../domain/constants/schedule.constants';
import { getRequiredPeriods, validatePeriodProfile } from '../domain/engines/period.engine';
import { OccurrenceCache, type GroupNormalizationResult } from '../domain/engines/recurrence.engine';
import type {
  CourseGroup,
  DatasetBundle,
  PeriodProfile,
  RankingPreferences,
  SchedulePlan,
  StoredDatasetMetadata,
} from '../domain/models';
import { useSelectionStore } from './selection.store';
import { useUiStore } from './ui.store';

const occurrenceCache = new OccurrenceCache();

interface WorkspaceState {
  initialized: boolean;
  loading: boolean;
  error: string | null;
  datasets: StoredDatasetMetadata[];
  activeDataset: DatasetBundle | null;
  periodProfiles: PeriodProfile[];
  activePeriodProfileId: string | null;
  plans: SchedulePlan[];
  activePlanId: string | null;
  rankingPreferences: RankingPreferences;
  normalizedMap: Map<string, GroupNormalizationResult>;
  missingPeriods: number[];

  bootstrap: () => Promise<void>;
  refreshDatasets: () => Promise<void>;
  switchDataset: (datasetId: string, preferredPlanId?: string | null) => Promise<void>;
  renameDatasetById: (datasetId: string, newName: string) => Promise<void>;
  deleteDatasetById: (datasetId: string) => Promise<void>;
  switchPlan: (planId: string) => Promise<void>;
  createNewPlan: (name: string, selectedGroupIds?: string[], lockedGroupIds?: string[]) => Promise<SchedulePlan | null>;
  duplicatePlanById: (planId: string, newName?: string) => Promise<SchedulePlan | null>;
  renamePlanById: (planId: string, newName: string) => Promise<void>;
  deletePlanById: (planId: string) => Promise<void>;
  savePeriodProfileItem: (profile: PeriodProfile) => Promise<void>;
  deletePeriodProfileItem: (id: string) => Promise<void>;
  setActivePeriodProfile: (id: string | null) => Promise<void>;
  updateRankingPreferences: (prefs: RankingPreferences) => Promise<void>;
  recomputeNormalization: () => void;
}

function computeNormalizationState(
  bundle: DatasetBundle | null,
  profiles: PeriodProfile[],
  activeProfileId: string | null,
): { normalizedMap: Map<string, GroupNormalizationResult>; missingPeriods: number[] } {
  if (!bundle) {
    return { normalizedMap: new Map(), missingPeriods: [] };
  }
  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? null;
  const required = getRequiredPeriods(bundle.groups);
  const validation = validatePeriodProfile(activeProfile?.periods ?? [], required);
  const normalizedMap = occurrenceCache.getNormalizedMap(
    bundle.dataset.id,
    bundle.groups,
    activeProfile,
    {
      startDate: bundle.dataset.startDate,
      endDate: bundle.dataset.endDate,
    },
  );
  return {
    normalizedMap,
    missingPeriods: validation.missingPeriods,
  };
}

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let autoSaveSubscribed = false;

function ensureAutoSaveSubscription() {
  if (autoSaveSubscribed) return;
  autoSaveSubscribed = true;

  useSelectionStore.subscribe((state, prevState) => {
    if (state.revision === prevState.revision || state.revision === 0) return;
    const activePlanId = state.activePlanId;
    if (!activePlanId) return;

    const selectedGroupIds = Object.values(state.selectionMap);
    const lockedGroupIds = [...state.lockedGroupIds];
    const revision = state.revision;

    // Update local plans array in workspace store immediately for UI responsiveness
    useWorkspaceStore.setState((ws) => ({
      plans: ws.plans.map((p) =>
        p.id === activePlanId
          ? {
              ...p,
              selectedGroupIds,
              lockedGroupIds,
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    }));

    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      void savePlanSelectionQueued(activePlanId, selectedGroupIds, lockedGroupIds, revision);
    }, 120);
  });
}

async function flushPendingAutoSave(): Promise<void> {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    const sel = useSelectionStore.getState();
    if (sel.activePlanId && sel.revision > 0) {
      await savePlanSelectionQueued(
        sel.activePlanId,
        Object.values(sel.selectionMap),
        sel.lockedGroupIds,
        sel.revision,
      );
    }
  }
  await flushPlanWrites();
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  initialized: false,
  loading: true,
  error: null,
  datasets: [],
  activeDataset: null,
  periodProfiles: [],
  activePeriodProfileId: null,
  plans: [],
  activePlanId: null,
  rankingPreferences: {
    ...DEFAULT_RANKING_PREFERENCES,
    weights: { ...DEFAULT_RANKING_PREFERENCES.weights },
    preferredTeachers: [],
  },
  normalizedMap: new Map(),
  missingPeriods: [],

  bootstrap: async () => {
    ensureAutoSaveSubscription();
    set({ loading: true, error: null });
    try {
      const [settings, datasets, periodProfiles] = await Promise.all([
        loadWorkspaceSettings(),
        listDatasets(),
        listPeriodProfiles(),
      ]);

      useUiStore.getState().hydrateSettings(settings);

      const resolvedProfileId =
        settings.activePeriodProfileId &&
        periodProfiles.some((p) => p.id === settings.activePeriodProfileId)
          ? settings.activePeriodProfileId
          : (periodProfiles[0]?.id ?? null);

      const resolvedDatasetId =
        settings.activeDatasetId && datasets.some((d) => d.id === settings.activeDatasetId)
          ? settings.activeDatasetId
          : (datasets[0]?.id ?? null);

      set({
        datasets,
        periodProfiles,
        activePeriodProfileId: resolvedProfileId,
      });

      if (resolvedDatasetId) {
        await get().switchDataset(resolvedDatasetId, settings.activePlanId);
      } else {
        useSelectionStore.getState().hydrateFromPlan(null, new Map());
        set({
          activeDataset: null,
          plans: [],
          activePlanId: null,
          normalizedMap: new Map(),
          missingPeriods: [],
        });
      }

      set({ initialized: true, loading: false });
    } catch (err) {
      set({
        initialized: true,
        loading: false,
        error: mapDatabaseError(err),
      });
    }
  },

  refreshDatasets: async () => {
    const datasets = await listDatasets();
    set({ datasets });
  },

  switchDataset: async (datasetId, preferredPlanId) => {
    await flushPendingAutoSave();
    useUiStore.getState().setPreviewCandidateGroupIds(null);
    useUiStore.getState().setHoveredGroupId(null);

    const [bundle, plans, prefs, datasets] = await Promise.all([
      getDatasetBundle(datasetId),
      listPlansByDataset(datasetId),
      getDatasetPreferences(datasetId),
      listDatasets(),
    ]);

    if (!bundle) {
      throw new Error(`Không tìm thấy Dataset "${datasetId}".`);
    }

    let resolvedPlans = plans;
    if (resolvedPlans.length === 0) {
      const defaultPlan = await createPlan(datasetId, 'Phương án 1');
      resolvedPlans = [defaultPlan];
    }

    const activePlan =
      (preferredPlanId ? resolvedPlans.find((p) => p.id === preferredPlanId) : undefined) ??
      resolvedPlans[0];

    const groupsById = new Map<string, CourseGroup>(bundle.groups.map((g) => [g.id, g]));
    useSelectionStore.getState().hydrateFromPlan(activePlan, groupsById);

    const { periodProfiles, activePeriodProfileId } = get();
    const { normalizedMap, missingPeriods } = computeNormalizationState(
      bundle,
      periodProfiles,
      activePeriodProfileId,
    );

    await Promise.all([
      setSetting('activeDatasetId', datasetId),
      setSetting('activePlanId', activePlan.id),
    ]);

    set({
      datasets,
      activeDataset: bundle,
      plans: resolvedPlans,
      activePlanId: activePlan.id,
      rankingPreferences: prefs,
      normalizedMap,
      missingPeriods,
    });
  },

  renameDatasetById: async (datasetId, newName) => {
    await repoRenameDataset(datasetId, newName);
    const datasets = await listDatasets();
    const active = get().activeDataset;
    set({
      datasets,
      activeDataset:
        active && active.dataset.id === datasetId
          ? { ...active, dataset: { ...active.dataset, name: newName.trim() } }
          : active,
    });
  },

  deleteDatasetById: async (datasetId) => {
    await flushPendingAutoSave();
    const { nextActiveDatasetId } = await repoDeleteDataset(datasetId);
    const datasets = await listDatasets();
    set({ datasets });

    if (get().activeDataset?.dataset.id === datasetId) {
      if (nextActiveDatasetId) {
        await get().switchDataset(nextActiveDatasetId);
      } else {
        useSelectionStore.getState().hydrateFromPlan(null, new Map());
        set({
          activeDataset: null,
          plans: [],
          activePlanId: null,
          normalizedMap: new Map(),
          missingPeriods: [],
        });
      }
    }
  },

  switchPlan: async (planId) => {
    await flushPendingAutoSave();
    useUiStore.getState().setPreviewCandidateGroupIds(null);
    const { plans, activeDataset } = get();
    const target = plans.find((p) => p.id === planId);
    if (!target || !activeDataset) return;

    const groupsById = new Map(activeDataset.groups.map((g) => [g.id, g]));
    useSelectionStore.getState().hydrateFromPlan(target, groupsById);
    await setSetting('activePlanId', target.id);
    set({ activePlanId: target.id });
  },

  createNewPlan: async (name, selectedGroupIds = [], lockedGroupIds = []) => {
    const { activeDataset } = get();
    if (!activeDataset) return null;
    await flushPendingAutoSave();
    const plan = await createPlan(activeDataset.dataset.id, name, selectedGroupIds, lockedGroupIds);
    const plans = await listPlansByDataset(activeDataset.dataset.id);
    set({ plans });
    await get().switchPlan(plan.id);
    return plan;
  },

  duplicatePlanById: async (planId, newName) => {
    const { activeDataset } = get();
    if (!activeDataset) return null;
    await flushPendingAutoSave();
    const copy = await duplicatePlan(planId, newName);
    const plans = await listPlansByDataset(activeDataset.dataset.id);
    set({ plans });
    return copy;
  },

  renamePlanById: async (planId, newName) => {
    await repoRenamePlan(planId, newName);
    const { activeDataset } = get();
    if (!activeDataset) return;
    const plans = await listPlansByDataset(activeDataset.dataset.id);
    set({ plans });
  },

  deletePlanById: async (planId) => {
    const { activeDataset, activePlanId } = get();
    if (!activeDataset) return;
    await flushPendingAutoSave();
    await repoDeletePlan(planId);
    let plans = await listPlansByDataset(activeDataset.dataset.id);
    if (plans.length === 0) {
      const fallback = await createPlan(activeDataset.dataset.id, 'Phương án 1');
      plans = [fallback];
    }
    set({ plans });
    if (activePlanId === planId) {
      await get().switchPlan(plans[0].id);
    }
  },

  savePeriodProfileItem: async (profile) => {
    await repoSavePeriodProfile(profile);
    const periodProfiles = await listPeriodProfiles();
    const nextActiveId = get().activePeriodProfileId ?? profile.id;
    await setSetting('activePeriodProfileId', nextActiveId);
    const { normalizedMap, missingPeriods } = computeNormalizationState(
      get().activeDataset,
      periodProfiles,
      nextActiveId,
    );
    set({
      periodProfiles,
      activePeriodProfileId: nextActiveId,
      normalizedMap,
      missingPeriods,
    });
  },

  deletePeriodProfileItem: async (id) => {
    await repoDeletePeriodProfile(id);
    const periodProfiles = await listPeriodProfiles();
    const nextActiveId =
      get().activePeriodProfileId === id ? (periodProfiles[0]?.id ?? null) : get().activePeriodProfileId;
    await setSetting('activePeriodProfileId', nextActiveId);
    const { normalizedMap, missingPeriods } = computeNormalizationState(
      get().activeDataset,
      periodProfiles,
      nextActiveId,
    );
    set({
      periodProfiles,
      activePeriodProfileId: nextActiveId,
      normalizedMap,
      missingPeriods,
    });
  },

  setActivePeriodProfile: async (id) => {
    await setSetting('activePeriodProfileId', id);
    const { activeDataset, periodProfiles } = get();
    const { normalizedMap, missingPeriods } = computeNormalizationState(
      activeDataset,
      periodProfiles,
      id,
    );
    set({
      activePeriodProfileId: id,
      normalizedMap,
      missingPeriods,
    });
  },

  updateRankingPreferences: async (prefs) => {
    const { activeDataset } = get();
    set({ rankingPreferences: prefs });
    if (activeDataset) {
      await saveDatasetPreferences(activeDataset.dataset.id, prefs);
    }
  },

  recomputeNormalization: () => {
    const { activeDataset, periodProfiles, activePeriodProfileId } = get();
    const { normalizedMap, missingPeriods } = computeNormalizationState(
      activeDataset,
      periodProfiles,
      activePeriodProfileId,
    );
    set({ normalizedMap, missingPeriods });
  },
}));
