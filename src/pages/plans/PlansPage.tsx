import { GitCompare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PlanList } from '../../features/plan-management/PlanList';
import { Button } from '../../shared/components';

export function PlansPage() {
  return (
    <div style={{ padding: '20px 24px', maxWidth: 1150, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Quản lý phương án đăng ký</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            Tạo, nhân bản, đổi tên và chuyển đổi các phương án đăng ký tín chỉ độc lập.
          </p>
        </div>
        <Link to="/plans/compare">
          <Button variant="secondary">
            <GitCompare size={15} /> So sánh phương án
          </Button>
        </Link>
      </div>
      <PlanList />
    </div>
  );
}
