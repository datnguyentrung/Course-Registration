import type {
  AutoScheduleProgress,
  AutoScheduleResult,
  CandidatePlan,
  CourseGroup,
  HardConstraints,
  NoSolutionDiagnosis,
  RankingPreferences,
  ScheduleOccurrence,
  Subject,
} from '../models';
import { doOccurrencesOverlap } from './conflict.engine';
import { compareCandidatePlans, evaluateRanking } from './ranking.engine';
import type { GroupNormalizationResult } from './recurrence.engine';
import { matchesTeacherTerm } from './text.utils';

export interface AutoScheduleInput {
  runId: string;
  subjects: readonly Subject[];
  groups: readonly CourseGroup[];
  normalizedMap: Map<string, GroupNormalizationResult>;
  constraints: HardConstraints;
  preferences: RankingPreferences;
  topK?: number;
  maxNodes?: number;
  onProgress?: (progress: AutoScheduleProgress) => void;
  isCancelled?: () => boolean;
}

function groupsConflict(
  occsA: readonly ScheduleOccurrence[],
  occsB: readonly ScheduleOccurrence[],
): boolean {
  if (occsA.length === 0 || occsB.length === 0) return false;
  for (const a of occsA) {
    for (const b of occsB) {
      if (doOccurrencesOverlap(a, b)) return true;
    }
  }
  return false;
}

function violatesHardConstraints(
  group: CourseGroup,
  occurrences: readonly ScheduleOccurrence[],
  constraints: HardConstraints,
): boolean {
  const forbiddenDaySet = new Set(constraints.forbiddenWeekdays);
  const forbiddenTeachers = (constraints.forbiddenTeachers ?? [])
    .map((t) => t.trim())
    .filter(Boolean);

  if (forbiddenTeachers.length > 0) {
    for (const rule of group.scheduleRules) {
      if (rule.teacher && matchesTeacherTerm(rule.teacher, forbiddenTeachers)) {
        return true;
      }
    }
  }

  for (const occ of occurrences) {
    if (forbiddenDaySet.has(occ.weekday)) return true;
    if (
      forbiddenTeachers.length > 0 &&
      occ.teacher &&
      matchesTeacherTerm(occ.teacher, forbiddenTeachers)
    ) {
      return true;
    }
    for (const win of constraints.forbiddenTimeWindows) {
      if (win.weekday !== null && win.weekday !== occ.weekday) continue;
      if (occ.startMinute < win.endMinute && win.startMinute < occ.endMinute) {
        return true;
      }
    }
  }
  return false;
}

export function solveAutoSchedule(input: AutoScheduleInput): AutoScheduleResult {
  const startTime = performance.now();
  const topK = Math.max(1, Math.min(100, input.topK ?? 20));
  const maxNodes = input.maxNodes ?? 1_000_000;

  const subjectsByCode = new Map<string, Subject>();
  for (const s of input.subjects) {
    subjectsByCode.set(s.code, s);
  }

  const groupsById = new Map<string, CourseGroup>();
  for (const g of input.groups) {
    groupsById.set(g.id, g);
  }

  const requiredCodes = Array.from(
    new Set(
      input.constraints.requiredSubjectCodes.filter((code) => subjectsByCode.has(code)),
    ),
  ).sort();

  if (requiredCodes.length === 0) {
    return {
      runId: input.runId,
      status: 'NO_SOLUTION',
      candidates: [],
      stats: { exploredNodes: 0, prunedBranches: 0, validSolutionsFound: 0, elapsedMs: 0 },
      diagnosis: {
        summary: 'Chưa có học phần nào được chọn để xếp lịch.',
        verifiedCauses: ['Danh sách học phần bắt buộc đang trống.'],
        suggestions: ['Chọn ít nhất 1 học phần trong danh sách yêu cầu.'],
      },
    };
  }

  // Validate locked groups
  const lockedBySubject = new Map<string, string>();
  const lockedCauses: string[] = [];
  for (const lockedId of input.constraints.lockedGroupIds) {
    const g = groupsById.get(lockedId);
    if (!g || !requiredCodes.includes(g.subjectCode)) continue;
    const prev = lockedBySubject.get(g.subjectCode);
    if (prev && prev !== lockedId) {
      lockedCauses.push(
        `Học phần ${g.subjectCode} có nhiều hơn một nhóm bị khóa (${prev} và ${lockedId}).`,
      );
    }
    lockedBySubject.set(g.subjectCode, lockedId);
  }

  if (lockedCauses.length > 0) {
    return {
      runId: input.runId,
      status: 'NO_SOLUTION',
      candidates: [],
      stats: {
        exploredNodes: 0,
        prunedBranches: 0,
        validSolutionsFound: 0,
        elapsedMs: Math.round(performance.now() - startTime),
      },
      diagnosis: {
        summary: 'Xung đột giữa các nhóm đã khóa.',
        verifiedCauses: lockedCauses,
        suggestions: ['Mở khóa bớt nhóm cho cùng một học phần.'],
      },
    };
  }

  // Build candidate domains per subject after applying Hard Constraints & Locked Groups
  const emptyDomainCauses: string[] = [];
  const rawDomains = new Map<string, CourseGroup[]>();

  for (const code of requiredCodes) {
    const lockedId = lockedBySubject.get(code);
    const subjectGroups = input.groups
      .filter((g) => g.subjectCode === code)
      .sort((a, b) => a.id.localeCompare(b.id));

    const validForSubject: CourseGroup[] = [];
    for (const g of subjectGroups) {
      if (lockedId && g.id !== lockedId) continue;
      const norm = input.normalizedMap.get(g.id);
      if (!norm) continue;
      if (norm.missingPeriods.length > 0) continue;
      if (norm.hasInternalSelfConflict) continue;
      if (violatesHardConstraints(g, norm.occurrences, input.constraints)) continue;
      validForSubject.push(g);
    }

    if (validForSubject.length === 0) {
      emptyDomainCauses.push(
        lockedId
          ? `Nhóm đã khóa ${lockedId} của học phần ${code} vi phạm ràng buộc ngày/giờ cấm, giảng viên muốn né hoặc thiếu cấu hình tiết.`
          : `Học phần ${code} không còn nhóm nào khả dụng sau khi áp dụng ràng buộc ngày/giờ cấm và giảng viên muốn né.`,
      );
    }
    rawDomains.set(code, validForSubject);
  }

  if (emptyDomainCauses.length > 0) {
    return {
      runId: input.runId,
      status: 'NO_SOLUTION',
      candidates: [],
      stats: {
        exploredNodes: 0,
        prunedBranches: 0,
        validSolutionsFound: 0,
        elapsedMs: Math.round(performance.now() - startTime),
      },
      diagnosis: {
        summary: 'Một hoặc nhiều học phần không có nhóm khả dụng thỏa mãn điều kiện bắt buộc.',
        verifiedCauses: emptyDomainCauses,
        suggestions: [
          'Nới lỏng ngày cấm hoặc khung giờ cấm.',
          'Kiểm tra lại các nhóm đang khóa hoặc cấu hình bảng tiết học.',
        ],
      },
    };
  }

  // Order subjects by MRV (ascending domain size, tie-break by subjectCode)
  const orderedSubjects = [...requiredCodes].sort((a, b) => {
    const diff = rawDomains.get(a)!.length - rawDomains.get(b)!.length;
    return diff !== 0 ? diff : a.localeCompare(b);
  });

  // Flatten all surviving groups and assign dense integer indices for Conflict Matrix
  const flatGroups: CourseGroup[] = [];
  const flatOccs: ScheduleOccurrence[][] = [];
  const domainIndices: number[][] = [];

  for (const code of orderedSubjects) {
    const dom = rawDomains.get(code)!;
    const indices: number[] = [];
    for (const g of dom) {
      const idx = flatGroups.length;
      flatGroups.push(g);
      flatOccs.push(input.normalizedMap.get(g.id)?.occurrences ?? []);
      indices.push(idx);
    }
    domainIndices.push(indices);
  }

  const totalCandidates = flatGroups.length;
  const conflictMatrix = new Uint8Array(totalCandidates * totalCandidates);
  for (let i = 0; i < totalCandidates; i++) {
    for (let j = i + 1; j < totalCandidates; j++) {
      if (groupsConflict(flatOccs[i], flatOccs[j])) {
        conflictMatrix[i * totalCandidates + j] = 1;
        conflictMatrix[j * totalCandidates + i] = 1;
      }
    }
  }

  const numVars = orderedSubjects.length;
  const chosenIndices: number[] = new Array(numVars).fill(-1);
  const topCandidates: Omit<CandidatePlan, 'rank'>[] = [];
  let exploredNodes = 0;
  let prunedBranches = 0;
  let validSolutionsFound = 0;
  let cancelled = false;
  let limitReached = false;

  const insertTopK = (candidate: Omit<CandidatePlan, 'rank'>) => {
    topCandidates.push(candidate);
    topCandidates.sort(compareCandidatePlans);
    if (topCandidates.length > topK) {
      topCandidates.length = topK;
    }
  };

  const isCompatibleWithAssigned = (candIdx: number, depth: number): boolean => {
    const rowOffset = candIdx * totalCandidates;
    for (let d = 0; d < depth; d++) {
      if (conflictMatrix[rowOffset + chosenIndices[d]] === 1) {
        return false;
      }
    }
    return true;
  };

  const forwardCheckPasses = (depth: number): boolean => {
    for (let nextVar = depth + 1; nextVar < numVars; nextVar++) {
      const dom = domainIndices[nextVar];
      let hasValid = false;
      for (let k = 0; k < dom.length; k++) {
        if (isCompatibleWithAssigned(dom[k], depth + 1)) {
          hasValid = true;
          break;
        }
      }
      if (!hasValid) return false;
    }
    return true;
  };

  const backtrack = (depth: number) => {
    if (cancelled || limitReached) return;
    if (input.isCancelled?.()) {
      cancelled = true;
      return;
    }
    if (exploredNodes >= maxNodes) {
      limitReached = true;
      return;
    }

    if (depth === numVars) {
      validSolutionsFound++;
      const groupIds: string[] = [];
      const allOccs: ScheduleOccurrence[] = [];
      for (let i = 0; i < numVars; i++) {
        const gIdx = chosenIndices[i];
        groupIds.push(flatGroups[gIdx].id);
        const occs = flatOccs[gIdx];
        for (let o = 0; o < occs.length; o++) {
          allOccs.push(occs[o]);
        }
      }
      const evaluated = evaluateRanking(
        groupIds,
        groupsById,
        subjectsByCode,
        allOccs,
        input.preferences,
      );
      insertTopK(evaluated);
      return;
    }

    const dom = domainIndices[depth];
    for (let i = 0; i < dom.length; i++) {
      if (cancelled || limitReached) return;
      const candIdx = dom[i];
      exploredNodes++;

      if (exploredNodes % 500 === 0) {
        if (input.isCancelled?.()) {
          cancelled = true;
          return;
        }
        input.onProgress?.({
          runId: input.runId,
          exploredNodes,
          prunedBranches,
          validSolutionsFound,
          elapsedMs: Math.round(performance.now() - startTime),
        });
      }

      if (!isCompatibleWithAssigned(candIdx, depth)) {
        prunedBranches++;
        continue;
      }

      chosenIndices[depth] = candIdx;
      if (depth + 1 < numVars && !forwardCheckPasses(depth)) {
        prunedBranches++;
        chosenIndices[depth] = -1;
        continue;
      }

      backtrack(depth + 1);
      chosenIndices[depth] = -1;
    }
  };

  backtrack(0);

  const elapsedMs = Math.round(performance.now() - startTime);
  const rankedCandidates: CandidatePlan[] = topCandidates.map((c, idx) => ({
    ...c,
    rank: idx + 1,
  }));

  let status: AutoScheduleResult['status'] = 'COMPLETED_EXHAUSTIVE';
  if (cancelled) {
    status = 'CANCELLED';
  } else if (limitReached) {
    status = 'LIMIT_REACHED';
  } else if (rankedCandidates.length === 0) {
    status = 'NO_SOLUTION';
  }

  let diagnosis: NoSolutionDiagnosis | undefined;
  if (status === 'NO_SOLUTION') {
    const verifiedCauses: string[] = [];
    // Pairwise compatibility verification
    for (let i = 0; i < numVars; i++) {
      for (let j = i + 1; j < numVars; j++) {
        let pairHasValid = false;
        for (const a of domainIndices[i]) {
          for (const b of domainIndices[j]) {
            if (conflictMatrix[a * totalCandidates + b] === 0) {
              pairHasValid = true;
              break;
            }
          }
          if (pairHasValid) break;
        }
        if (!pairHasValid) {
          verifiedCauses.push(
            `Hai học phần ${orderedSubjects[i]} và ${orderedSubjects[j]} không có cặp nhóm nào không trùng lịch với nhau.`,
          );
        }
      }
    }
    if (verifiedCauses.length === 0) {
      verifiedCauses.push(
        'Mỗi cặp học phần riêng lẻ có thể ghép được nhưng không tồn tại tổ hợp đồng thời cho tất cả các học phần đã chọn.',
      );
    }

    diagnosis = {
      summary: 'Không tìm thấy phương án xếp lịch hợp lệ thỏa mãn toàn bộ ràng buộc.',
      verifiedCauses,
      suggestions: [
        'Giảm bớt số học phần bắt buộc hoặc mở khóa các nhóm đã khóa.',
        'Nới lỏng khung giờ cấm hoặc ngày cấm.',
      ],
    };
  }

  return {
    runId: input.runId,
    status,
    candidates: rankedCandidates,
    stats: {
      exploredNodes,
      prunedBranches,
      validSolutionsFound,
      elapsedMs,
    },
    diagnosis,
  };
}
