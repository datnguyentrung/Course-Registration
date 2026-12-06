import { Copy, Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../shared/components';
import { useSelectionStore } from '../../stores/selection.store';
import { useWorkspaceStore } from '../../stores/workspace.store';

export function PlanSelector() {
  const plans = useWorkspaceStore((s) => s.plans);
  const activePlanId = useWorkspaceStore((s) => s.activePlanId);
  const switchPlan = useWorkspaceStore((s) => s.switchPlan);
  const createNewPlan = useWorkspaceStore((s) => s.createNewPlan);
  const duplicatePlanById = useWorkspaceStore((s) => s.duplicatePlanById);
  const resetSelection = useSelectionStore((s) => s.resetSelection);

  const handleQuickCreate = async () => {
    const plan = await createNewPlan(`Phương án ${plans.length + 1}`);
    if (plan) toast.success(`Đã tạo "${plan.name}".`);
  };

  const handleDuplicate = async () => {
    if (!activePlanId) return;
    const copy = await duplicatePlanById(activePlanId);
    if (copy) {
      await switchPlan(copy.id);
      toast.success(`Đã nhân bản thành "${copy.name}".`);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <select
        aria-label="Chọn phương án đang hoạt động"
        value={activePlanId ?? ''}
        onChange={(e) => {
          if (e.target.value) void switchPlan(e.target.value);
        }}
        style={{
          height: 28,
          padding: '0 8px',
          borderRadius: 4,
          border: '1px solid #CBD5E1',
          backgroundColor: '#FFFFFF',
          fontSize: 12,
          fontWeight: 500,
          maxWidth: 180,
        }}
        data-testid="plan-selector"
      >
        {plans.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <Button
        size="sm"
        variant="ghost"
        title="Tạo phương án mới"
        onClick={() => void handleQuickCreate()}
        data-testid="quick-create-plan-btn"
      >
        <Plus size={14} />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        title="Nhân bản phương án hiện tại"
        onClick={() => void handleDuplicate()}
        data-testid="quick-duplicate-plan-btn"
      >
        <Copy size={13} />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        title="Đặt lại lựa chọn"
        onClick={() => {
          resetSelection();
          toast.info('Đã bỏ chọn toàn bộ học phần trong phương án hiện tại.');
        }}
        data-testid="reset-selection-btn"
      >
        <RotateCcw size={13} />
      </Button>
    </div>
  );
}
