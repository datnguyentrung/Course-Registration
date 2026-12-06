import { PlanComparisonTable } from '../../features/plan-comparison/PlanComparisonTable';

export function PlanComparePage() {
  return (
    <div style={{ padding: '20px 24px', maxWidth: 1250, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>So sánh phương án đăng ký</h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
          Đánh giá và đối chiếu các phương án theo cùng một bộ tiêu chí và trọng số.
        </p>
      </div>
      <PlanComparisonTable />
    </div>
  );
}
