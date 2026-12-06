import { OccurrenceCache } from '../domain/engines/recurrence.engine';
import { solveAutoSchedule } from '../domain/engines/scheduling.engine';
import type {
  AutoScheduleWorkerRequest,
  AutoScheduleWorkerResponse,
} from './auto-schedule.protocol';

const cancelledRuns = new Set<string>();
const workerCache = new OccurrenceCache();

self.onmessage = (event: MessageEvent<AutoScheduleWorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'CANCEL') {
    cancelledRuns.add(msg.runId);
    return;
  }

  if (msg.type === 'START') {
    const { payload } = msg;
    const { runId } = payload;
    try {
      const normalizedMap = workerCache.getNormalizedMap(
        `${runId}-dataset`,
        payload.groups,
        payload.periodProfile,
        payload.datasetRange,
      );

      const result = solveAutoSchedule({
        runId,
        subjects: payload.subjects,
        groups: payload.groups,
        normalizedMap,
        constraints: payload.constraints,
        preferences: payload.preferences,
        topK: payload.topK,
        maxNodes: payload.maxNodes,
        isCancelled: () => cancelledRuns.has(runId),
        onProgress: (progress) => {
          const progressMsg: AutoScheduleWorkerResponse = {
            type: 'PROGRESS',
            payload: progress,
          };
          self.postMessage(progressMsg);
        },
      });

      cancelledRuns.delete(runId);
      const resultMsg: AutoScheduleWorkerResponse = {
        type: 'RESULT',
        payload: result,
      };
      self.postMessage(resultMsg);
    } catch (err) {
      cancelledRuns.delete(runId);
      const errorMsg: AutoScheduleWorkerResponse = {
        type: 'ERROR',
        runId,
        message: err instanceof Error ? err.message : 'Lỗi thực thi thuật toán xếp lịch.',
      };
      self.postMessage(errorMsg);
    }
  }
};
