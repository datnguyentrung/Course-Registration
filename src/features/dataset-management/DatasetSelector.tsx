import { useWorkspaceStore } from '../../stores/workspace.store';

export function DatasetSelector() {
  const datasets = useWorkspaceStore((s) => s.datasets);
  const activeDatasetId = useWorkspaceStore((s) => s.activeDataset?.dataset.id ?? '');
  const switchDataset = useWorkspaceStore((s) => s.switchDataset);

  if (datasets.length === 0) {
    return <span style={{ fontSize: 12, color: '#64748B' }}>Chưa có Dataset</span>;
  }

  return (
    <select
      aria-label="Chọn Dataset đang hoạt động"
      value={activeDatasetId}
      onChange={(e) => {
        if (e.target.value) void switchDataset(e.target.value);
      }}
      style={{
        height: 28,
        padding: '0 8px',
        borderRadius: 4,
        border: '1px solid #CBD5E1',
        backgroundColor: '#FFFFFF',
        fontSize: 12,
        fontWeight: 500,
        maxWidth: 230,
      }}
      data-testid="dataset-selector"
    >
      {datasets.map((d) => (
        <option key={d.id} value={d.id}>
          {d.name} ({d.semesterCode})
        </option>
      ))}
    </select>
  );
}
