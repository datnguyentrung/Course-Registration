import { create } from 'zustand';
import type { CourseGroup, SchedulePlan, SelectionMap } from '../domain/models';

export interface SelectionSnapshot {
  selectionMap: SelectionMap;
  lockedGroupIds: string[];
}

interface SelectionState {
  selectionMap: SelectionMap;
  lockedGroupIds: string[];
  past: SelectionSnapshot[];
  future: SelectionSnapshot[];
  revision: number;
  activePlanId: string | null;

  hydrateFromPlan: (plan: SchedulePlan | null, groupsById: Map<string, CourseGroup>) => void;
  toggleGroup: (groupId: string, subjectCode: string) => void;
  selectGroup: (groupId: string, subjectCode: string) => void;
  deselectSubject: (subjectCode: string) => void;
  toggleLockGroup: (groupId: string, subjectCode: string) => void;
  replaceSelection: (nextMap: SelectionMap, nextLocked?: string[]) => void;
  resetSelection: () => void;
  undo: () => void;
  redo: () => void;
}

const MAX_HISTORY = 100;

function cloneSnapshot(state: SelectionState): SelectionSnapshot {
  return {
    selectionMap: { ...state.selectionMap },
    lockedGroupIds: [...state.lockedGroupIds],
  };
}

function pushHistory(past: SelectionSnapshot[], snap: SelectionSnapshot): SelectionSnapshot[] {
  const next = [...past, snap];
  if (next.length > MAX_HISTORY) {
    next.shift();
  }
  return next;
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  selectionMap: {},
  lockedGroupIds: [],
  past: [],
  future: [],
  revision: 0,
  activePlanId: null,

  hydrateFromPlan: (plan, groupsById) => {
    if (!plan) {
      set({
        selectionMap: {},
        lockedGroupIds: [],
        past: [],
        future: [],
        revision: 0,
        activePlanId: null,
      });
      return;
    }

    const selectionMap: SelectionMap = {};
    const validSelectedSet = new Set<string>();
    for (const gid of plan.selectedGroupIds) {
      const g = groupsById.get(gid);
      if (g) {
        selectionMap[g.subjectCode] = gid;
        validSelectedSet.add(gid);
      }
    }

    // BR-18: only keep lockedGroupIds that are actually selected
    const lockedGroupIds = plan.lockedGroupIds.filter((gid) => validSelectedSet.has(gid));

    set({
      selectionMap,
      lockedGroupIds,
      past: [],
      future: [],
      revision: 0,
      activePlanId: plan.id,
    });
  },

  toggleGroup: (groupId, subjectCode) => {
    const state = get();
    const currentForSubject = state.selectionMap[subjectCode];
    const snap = cloneSnapshot(state);
    const nextMap = { ...state.selectionMap };
    let nextLocked = [...state.lockedGroupIds];

    if (currentForSubject === groupId) {
      // Deselect (BR-04, BR-18)
      delete nextMap[subjectCode];
      nextLocked = nextLocked.filter((id) => id !== groupId);
    } else {
      // Select or replace existing group for same subject (BR-01, BR-02, BR-18)
      if (currentForSubject) {
        nextLocked = nextLocked.filter((id) => id !== currentForSubject);
      }
      nextMap[subjectCode] = groupId;
    }

    set({
      selectionMap: nextMap,
      lockedGroupIds: nextLocked,
      past: pushHistory(state.past, snap),
      future: [],
      revision: state.revision + 1,
    });
  },

  selectGroup: (groupId, subjectCode) => {
    const state = get();
    const currentForSubject = state.selectionMap[subjectCode];
    if (currentForSubject === groupId) return;

    const snap = cloneSnapshot(state);
    const nextMap = { ...state.selectionMap, [subjectCode]: groupId };
    const nextLocked = currentForSubject
      ? state.lockedGroupIds.filter((id) => id !== currentForSubject)
      : [...state.lockedGroupIds];

    set({
      selectionMap: nextMap,
      lockedGroupIds: nextLocked,
      past: pushHistory(state.past, snap),
      future: [],
      revision: state.revision + 1,
    });
  },

  deselectSubject: (subjectCode) => {
    const state = get();
    const currentForSubject = state.selectionMap[subjectCode];
    if (!currentForSubject) return;

    const snap = cloneSnapshot(state);
    const nextMap = { ...state.selectionMap };
    delete nextMap[subjectCode];
    const nextLocked = state.lockedGroupIds.filter((id) => id !== currentForSubject);

    set({
      selectionMap: nextMap,
      lockedGroupIds: nextLocked,
      past: pushHistory(state.past, snap),
      future: [],
      revision: state.revision + 1,
    });
  },

  toggleLockGroup: (groupId, subjectCode) => {
    const state = get();
    const snap = cloneSnapshot(state);
    const isLocked = state.lockedGroupIds.includes(groupId);
    const nextMap = { ...state.selectionMap };
    let nextLocked = [...state.lockedGroupIds];

    if (isLocked) {
      nextLocked = nextLocked.filter((id) => id !== groupId);
    } else {
      // Locking a group also selects it if not already selected (and clears lock on old group of same subject)
      const prevForSubject = nextMap[subjectCode];
      if (prevForSubject && prevForSubject !== groupId) {
        nextLocked = nextLocked.filter((id) => id !== prevForSubject);
      }
      nextMap[subjectCode] = groupId;
      nextLocked.push(groupId);
    }

    set({
      selectionMap: nextMap,
      lockedGroupIds: nextLocked,
      past: pushHistory(state.past, snap),
      future: [],
      revision: state.revision + 1,
    });
  },

  replaceSelection: (nextMap, nextLocked) => {
    const state = get();
    const snap = cloneSnapshot(state);
    const selectedSet = new Set(Object.values(nextMap));
    const sanitizedLocked = (nextLocked ?? state.lockedGroupIds).filter((id) =>
      selectedSet.has(id),
    );

    set({
      selectionMap: { ...nextMap },
      lockedGroupIds: sanitizedLocked,
      past: pushHistory(state.past, snap),
      future: [],
      revision: state.revision + 1,
    });
  },

  resetSelection: () => {
    const state = get();
    if (Object.keys(state.selectionMap).length === 0 && state.lockedGroupIds.length === 0) {
      return;
    }
    const snap = cloneSnapshot(state);
    set({
      selectionMap: {},
      lockedGroupIds: [],
      past: pushHistory(state.past, snap),
      future: [],
      revision: state.revision + 1,
    });
  },

  undo: () => {
    const state = get();
    if (state.past.length === 0) return;
    const previous = state.past[state.past.length - 1];
    const currentSnap = cloneSnapshot(state);
    set({
      selectionMap: { ...previous.selectionMap },
      lockedGroupIds: [...previous.lockedGroupIds],
      past: state.past.slice(0, -1),
      future: [currentSnap, ...state.future].slice(0, MAX_HISTORY),
      revision: state.revision + 1,
    });
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return;
    const next = state.future[0];
    const currentSnap = cloneSnapshot(state);
    set({
      selectionMap: { ...next.selectionMap },
      lockedGroupIds: [...next.lockedGroupIds],
      past: pushHistory(state.past, currentSnap),
      future: state.future.slice(1),
      revision: state.revision + 1,
    });
  },
}));
