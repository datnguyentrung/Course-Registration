import { useState } from 'react';
import { Check, Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge, Button, EmptyState } from '../../shared/components';
import { useWorkspaceStore } from '../../stores/workspace.store';

export function PlanList() {
  const navigate = useNavigate();
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const plans = useWorkspaceStore((s) => s.plans);
  const activePlanId = useWorkspaceStore((s) => s.activePlanId);
  const switchPlan = useWorkspaceStore((s) => s.switchPlan);
  const createNewPlan = useWorkspaceStore((s) => s.createNewPlan);
  const duplicatePlanById = useWorkspaceStore((s) => s.duplicatePlanById);
  const renamePlanById = useWorkspaceStore((s) => s.renamePlanById);
  const deletePlanById = useWorkspaceStore((s) => s.deletePlanById);

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  if (!activeDataset) {
    return (
      <EmptyState
        title="Chưa có Dataset đang hoạt động"
        description="Vui lòng import hoặc chọn một Dataset trước khi quản lý phương án."
      />
    );
  }

  const subjectsByCode = new Map(activeDataset.subjects.map((s) => [s.code, s]));
  const groupsById = new Map(activeDataset.groups.map((g) => [g.id, g]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Tên phương án mới..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          data-testid="new-plan-name-input"
          style={{
            height: 34,
            padding: '0 10px',
            borderRadius: 6,
            border: '1px solid #CBD5E1',
            width: 260,
          }}
        />
        <Button
          variant="primary"
          onClick={() => {
            const name = newName.trim() || `Phương án ${plans.length + 1}`;
            void createNewPlan(name).then(() => {
              setNewName('');
              toast.success(`Đã tạo "${name}".`);
            });
          }}
          data-testid="create-plan-btn"
        >
          <Plus size={15} /> Tạo phương án
        </Button>
      </div>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }} data-testid="plans-table">
          <thead>
            <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
              <th style={{ padding: '10px 14px', textAlign: 'left' }}>Tên phương án</th>
              <th style={{ padding: '10px 14px', textAlign: 'left' }}>Số nhóm đã chọn</th>
              <th style={{ padding: '10px 14px', textAlign: 'left' }}>Tổng tín chỉ</th>
              <th style={{ padding: '10px 14px', textAlign: 'left' }}>Nhóm khóa</th>
              <th style={{ padding: '10px 14px', textAlign: 'left' }}>Trạng thái</th>
              <th style={{ padding: '10px 14px', textAlign: 'left' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => {
              const isActive = p.id === activePlanId;
              const isEditing = editingId === p.id;
              const uniqueSubjects = new Set<string>();
              for (const gid of p.selectedGroupIds) {
                const g = groupsById.get(gid);
                if (g) uniqueSubjects.add(g.subjectCode);
              }
              let credits = 0;
              for (const code of uniqueSubjects) {
                credits += subjectsByCode.get(code)?.credits ?? 0;
              }

              return (
                <tr key={p.id} style={{ borderBottom: '1px solid #E2E8F0' }} data-testid={`plan-row-${p.id}`}>
                  <td style={{ padding: '10px 14px' }}>
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          style={{ height: 28, padding: '0 8px', border: '1px solid #A52629', borderRadius: 4 }}
                          autoFocus
                        />
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() =>
                            void renamePlanById(p.id, editValue).then(() => {
                              setEditingId(null);
                              toast.success('Đã đổi tên phương án.');
                            })
                          }
                        >
                          <Check size={13} />
                        </Button>
                      </div>
                    ) : (
                      <strong>{p.name}</strong>
                    )}
                  </td>
                  <td style={{ padding: '10px 14px' }}>{p.selectedGroupIds.length}</td>
                  <td style={{ padding: '10px 14px' }}>{credits}</td>
                  <td style={{ padding: '10px 14px' }}>{p.lockedGroupIds.length}</td>
                  <td style={{ padding: '10px 14px' }}>
                    {isActive ? <Badge variant="success">Đang mở</Badge> : <Badge>Dự phòng</Badge>}
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {!isActive ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            void switchPlan(p.id).then(() => {
                              navigate('/');
                            })
                          }
                          data-testid={`switch-plan-${p.id}`}
                        >
                          Mở trên Workspace
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Nhân bản"
                        data-testid={`duplicate-plan-${p.id}`}
                        onClick={() =>
                          void duplicatePlanById(p.id).then((copy) => {
                            if (copy) toast.success(`Đã nhân bản "${copy.name}".`);
                          })
                        }
                      >
                        <Copy size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Đổi tên"
                        onClick={() => {
                          setEditingId(p.id);
                          setEditValue(p.name);
                        }}
                      >
                        <Edit3 size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Xóa phương án"
                        data-testid={`delete-plan-${p.id}`}
                        onClick={() => {
                          if (window.confirm(`Xóa phương án "${p.name}"?`)) {
                            void deletePlanById(p.id).then(() => toast.success('Đã xóa phương án.'));
                          }
                        }}
                      >
                        <Trash2 size={14} color="#EF4444" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
