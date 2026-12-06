import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/database/database';
import { getDatasetBundle, importDataset } from '../../src/database/repositories/dataset.repository';
import { DEFAULT_RANKING_PREFERENCES } from '../../src/domain/constants/schedule.constants';
import { detectConflicts } from '../../src/domain/engines/conflict.engine';
import { OccurrenceCache } from '../../src/domain/engines/recurrence.engine';
import { solveAutoSchedule } from '../../src/domain/engines/scheduling.engine';
import type { DatasetFile } from '../../src/domain/models';
import { includesVietnamese } from '../../src/shared/utils/vietnamese';
import { MOCK_TEST_PERIOD_PROFILE } from '../fixtures/mockPeriodProfile';

describe('Performance Benchmarks on ptit-20262.dataset.json', () => {
  beforeEach(async () => {
    await Promise.all([
      db.datasets.clear(),
      db.subjects.clear(),
      db.courseGroups.clear(),
      db.scheduleRules.clear(),
      db.schedulePlans.clear(),
    ]);
  });

  it('meets all NFR latency targets on real dataset', async () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve('references/ptit-20262.dataset.json'), 'utf8'),
    ) as DatasetFile;

    // 1. Import time (< 2000ms)
    const tImportStart = performance.now();
    await importDataset(raw, { mode: 'CREATE' });
    const importMs = Math.round(performance.now() - tImportStart);

    // 2. Restore time (< 1000ms)
    const tRestoreStart = performance.now();
    const bundle = await getDatasetBundle(raw.dataset.id);
    const restoreMs = Math.round(performance.now() - tRestoreStart);
    expect(bundle).not.toBeNull();

    // 3. Normalization + Selection conflict update (< 100ms)
    const cache = new OccurrenceCache();
    const normMap = cache.getNormalizedMap(raw.dataset.id, raw.groups, MOCK_TEST_PERIOD_PROFILE, {
      startDate: raw.dataset.startDate,
      endDate: raw.dataset.endDate,
    });
    const sampleSelected = [
      'INT1416:1:-',
      'INT1427:1:-',
      'INT1448:1:-',
      'INT1449:1:1',
      'INT14178:1:-',
      'SKD1108:1:-',
    ];
    const tSelStart = performance.now();
    const occs = sampleSelected.flatMap((gid) => normMap.get(gid)?.occurrences ?? []);
    const conflictRes = detectConflicts(occs);
    const selectionMs = Math.round((performance.now() - tSelStart) * 100) / 100;
    expect(conflictRes.segments.length).toBeGreaterThan(0);

    // 4. Table filtering (< 150ms)
    const tFilterStart = performance.now();
    const filtered = raw.groups.filter((g) => {
      const hay = `${g.subjectCode} ${g.roomText ?? ''} ${g.locationText ?? ''}`;
      return includesVietnamese(hay, 'ngoc truc');
    });
    const filterMs = Math.round((performance.now() - tFilterStart) * 100) / 100;
    expect(filtered.length).toBeGreaterThan(0);

    // 5. Auto Scheduling (< 3000ms)
    const autoRes = solveAutoSchedule({
      runId: 'bench-run',
      subjects: raw.subjects,
      groups: raw.groups,
      normalizedMap: normMap,
      constraints: {
        requiredSubjectCodes: raw.subjects.map((s) => s.code),
        lockedGroupIds: [],
        forbiddenWeekdays: [],
        forbiddenTimeWindows: [],
      },
      preferences: DEFAULT_RANKING_PREFERENCES,
      topK: 20,
    });

    console.log(
      '[BENCHMARK_METRICS]',
      JSON.stringify({
        importMs,
        restoreMs,
        selectionMs,
        filterMs,
        autoScheduleMs: autoRes.stats.elapsedMs,
        exploredNodes: autoRes.stats.exploredNodes,
        prunedBranches: autoRes.stats.prunedBranches,
        validSolutionsFound: autoRes.stats.validSolutionsFound,
      }),
    );

    expect(importMs).toBeLessThan(2000);
    expect(restoreMs).toBeLessThan(1000);
    expect(selectionMs).toBeLessThan(100);
    expect(filterMs).toBeLessThan(150);
    expect(autoRes.stats.elapsedMs).toBeLessThan(3000);
  });
});
