import { useMemo, useState } from 'react';
import { detectConflicts } from '../../domain/engines/conflict.engine';
import { computeScheduleMetrics, evaluateRanking } from '../../domain/engines/ranking.engine';
import type { ScheduleOccurrence } from '../../domain/models';
import { Badge, EmptyState } from '../../shared/components';
import { formatDurationMinutes } from '../../shared/utils/time.utils';
import { useWorkspaceStore } from '../../stores/workspace.store';

export function PlanComparisonTable() {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const plans = useWorkspaceStore((s) => s.plans);
  const normalizedMap = useWorkspaceStore((s) => s.normalizedMap);
  const rankingPreferences = useWorkspaceStore((s) => s.rankingPreferences);

  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>(() =>
    plans.slice(0, 3).map((p) => p.id),
  );

  const compared = useMemo(() => {
    if (!activeDataset) return [];
    const groupsById = new Map(activeDataset.groups.map((g) => [g.id, g]));
    const subjectsByCode = new Map(activeDataset.subjects.map((s) => [s.code, s]));

    return plans
      .filter((p) => selectedPlanIds.includes(p.id))
      .map((plan) => {
        const occs: ScheduleOccurrence[] = [];
        for (const gid of plan.selectedGroupIds) {
          const list = normalizedMap.get(gid)?.occurrences ?? [];
          for (const o of list) occs.push(o);
        }
        const conflicts = detectConflicts(occs);
        const metrics = computeScheduleMetrics(occs, rankingPreferences);
        const ranking = evaluateRanking(
          plan.selectedGroupIds,
          groupsById,
          subjectsByCode,
          occs,
          rankingPreferences,
        );

        return {
          plan,
          conflicts,
          metrics,
          ranking,
          groupMap: new Map(
            plan.selectedGroupIds
              .map((gid) => groupsById.get(gid))
              .filter((g): g is NonNullable<typeof g> => Boolean(g))
              .map((g) => [g.subjectCode, g]),
          ),
        };
      });
  }, [activeDataset, plans, selectedPlanIds, normalizedMap, rankingPreferences]);

  if (!activeDataset || plans.length === 0) {
    return (
      <EmptyState
        title="Chưa có dữ liệu phương án để so sánh"
        description="Vui lòng chọn Dataset và tạo ít nhất 2 phương án."
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          padding: 12,
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 8,
        }}
      >
        <strong style={{ fontSize: 13 }}>Chọn phương án so sánh:</strong>
        {plans.map((p) => {
          const checked = selectedPlanIds.includes(p.id);
          return (
            <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  if (e.target.checked) setSelectedPlanIds((prev) => [...prev, p.id]);
                  else setSelectedPlanIds((prev) => prev.filter((id) => id !== p.id));
                }}
              />
              <span>{p.name}</span>
            </label>
          );
        })}
      </div>

      {compared.length === 0 ? (
        <EmptyState title="Chưa chọn phương án nào" description="Tick chọn ít nhất 1 phương án phía trên." />
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 8,
            overflowX: 'auto',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }} data-testid="plan-comparison-table">
            <thead>
              <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                <th style={{ padding: '10px 14px', textAlign: 'left', minWidth: 220 }}>Tiêu chí</th>
                {compared.map((c) => (
                  <th key={c.plan.id} style={{ padding: '10px 14px', textAlign: 'left', minWidth: 180 }}>
                    {c.plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px', fontWeight: 600 }}>Điểm xếp hạng (Ranking Score)</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>
                    <Badge variant="primary">{c.ranking.finalScore} / 100</Badge>
                  </td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Số học phần</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>{c.ranking.subjectCount}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Tổng số tín chỉ</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>{c.ranking.totalCredits}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Số ngày đi học</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>{c.metrics.attendanceDays}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Tổng thời gian học</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>{formatDurationMinutes(c.metrics.totalStudyMinutes)}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Số khoảng trùng lịch</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>
                    <Badge variant={c.conflicts.conflictCount > 0 ? 'danger' : 'success'}>
                      {c.conflicts.conflictCount}
                    </Badge>
                  </td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Tổng thời lượng trùng lịch</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>
                    {formatDurationMinutes(c.conflicts.totalConflictMinutes)}
                  </td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Tổng thời gian chờ giữa các môn</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>
                    {formatDurationMinutes(c.metrics.totalIdleMinutes)}
                  </td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Số ngày học cuối tuần</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>{c.metrics.weekendAttendanceDays}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Số buổi học sớm</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>{c.metrics.earlySessions}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '8px 14px' }}>Số buổi học tối</td>
                {compared.map((c) => (
                  <td key={c.plan.id} style={{ padding: '8px 14px' }}>{c.metrics.lateSessions}</td>
                ))}
              </tr>
              {activeDataset.subjects.map((subj) => (
                <tr key={subj.code} style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '8px 14px', color: '#64748B' }}>
                    {subj.code} – {subj.name}
                  </td>
                  {compared.map((c) => {
                    const g = c.groupMap.get(subj.code);
                    return (
                      <td key={c.plan.id} style={{ padding: '8px 14px', fontSize: 12 }}>
                        {g ? `Nhóm ${g.group}${g.subgroup ? '.' + g.subgroup : ''}` : '-'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
