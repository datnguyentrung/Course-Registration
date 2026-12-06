import type { OccupancySegment, ScheduleOccurrence } from '../models';

interface SweepEvent {
  minute: number;
  kind: 'END' | 'START';
  occurrence: ScheduleOccurrence;
}

/**
 * Sweep-line algorithm over half-open intervals [startMinute, endMinute).
 * Produces disjoint OccupancySegments per date.
 * Touching intervals (a.endMinute === b.startMinute) have END processed before START,
 * so they never overlap or conflict.
 */
export function computeOccupancySegments(
  occurrences: readonly ScheduleOccurrence[],
): OccupancySegment[] {
  if (occurrences.length === 0) return [];

  const byDate = new Map<string, ScheduleOccurrence[]>();
  for (const occ of occurrences) {
    const list = byDate.get(occ.date);
    if (list) list.push(occ);
    else byDate.set(occ.date, [occ]);
  }

  const segments: OccupancySegment[] = [];
  const sortedDates = Array.from(byDate.keys()).sort();

  for (const date of sortedDates) {
    const dayOccs = byDate.get(date)!;
    const events: SweepEvent[] = [];

    for (const occ of dayOccs) {
      if (occ.startMinute >= occ.endMinute) continue;
      events.push({ minute: occ.startMinute, kind: 'START', occurrence: occ });
      events.push({ minute: occ.endMinute, kind: 'END', occurrence: occ });
    }

    // Sort by minute ascending; at the same minute process END before START
    events.sort((a, b) => {
      if (a.minute !== b.minute) return a.minute - b.minute;
      if (a.kind === b.kind) return 0;
      return a.kind === 'END' ? -1 : 1;
    });

    const active = new Map<string, ScheduleOccurrence>();
    let idx = 0;
    let prevMinute: number | null = null;

    while (idx < events.length) {
      const currentMinute = events[idx].minute;

      if (prevMinute !== null && currentMinute > prevMinute && active.size > 0) {
        const activeList = Array.from(active.values());
        const groupSet = new Set<string>();
        const subjectSet = new Set<string>();
        const occIds: string[] = [];

        for (const item of activeList) {
          occIds.push(item.id);
          groupSet.add(item.groupId);
          subjectSet.add(item.subjectCode);
        }

        segments.push({
          date,
          startMinute: prevMinute,
          endMinute: currentMinute,
          occurrenceIds: occIds,
          groupIds: Array.from(groupSet),
          subjectCodes: Array.from(subjectSet),
          occupancyCount: active.size,
        });
      }

      while (idx < events.length && events[idx].minute === currentMinute) {
        const ev = events[idx];
        if (ev.kind === 'END') {
          active.delete(ev.occurrence.id);
        } else {
          active.set(ev.occurrence.id, ev.occurrence);
        }
        idx++;
      }

      prevMinute = currentMinute;
    }
  }

  return segments;
}
