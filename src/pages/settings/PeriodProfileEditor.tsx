import { useMemo, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getRequiredPeriods, validatePeriodProfile } from '../../domain/engines/period.engine';
import type { PeriodDefinition, PeriodProfile } from '../../domain/models';
import { Badge, Button } from '../../shared/components';
import { hhmmToMinutes, minutesToHHmm } from '../../shared/utils/time.utils';
import { useWorkspaceStore } from '../../stores/workspace.store';
import styles from './SettingsPage.module.scss';

interface EditablePeriodRow {
  period: number;
  startStr: string;
  endStr: string;
}

function toEditableRows(periods: PeriodDefinition[], requiredPeriods: number[]): EditablePeriodRow[] {
  const map = new Map<number, PeriodDefinition>(periods.map((p) => [p.period, p]));
  const allNums = Array.from(
    new Set([...periods.map((p) => p.period), ...requiredPeriods]),
  ).sort((a, b) => a - b);

  return allNums.map((num) => {
    const def = map.get(num);
    return {
      period: num,
      startStr: def ? minutesToHHmm(def.startMinute) : '',
      endStr: def ? minutesToHHmm(def.endMinute) : '',
    };
  });
}

export function PeriodProfileEditor() {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const periodProfiles = useWorkspaceStore((s) => s.periodProfiles);
  const activePeriodProfileId = useWorkspaceStore((s) => s.activePeriodProfileId);
  const savePeriodProfileItem = useWorkspaceStore((s) => s.savePeriodProfileItem);
  const deletePeriodProfileItem = useWorkspaceStore((s) => s.deletePeriodProfileItem);
  const setActivePeriodProfile = useWorkspaceStore((s) => s.setActivePeriodProfile);

  const requiredPeriods = useMemo(
    () => (activeDataset ? getRequiredPeriods(activeDataset.groups) : []),
    [activeDataset],
  );

  const selectedProfile = useMemo(
    () => periodProfiles.find((p) => p.id === activePeriodProfileId) ?? null,
    [periodProfiles, activePeriodProfileId],
  );

  const [profileName, setProfileName] = useState(selectedProfile?.name ?? 'Cấu hình tiết học');
  const [rows, setRows] = useState<EditablePeriodRow[]>(() =>
    toEditableRows(selectedProfile?.periods ?? [], requiredPeriods),
  );
  const [syncedKey, setSyncedKey] = useState(
    `${selectedProfile?.id ?? 'none'}|${selectedProfile?.updatedAt ?? ''}|${requiredPeriods.join(',')}`,
  );
  const currentKey = `${selectedProfile?.id ?? 'none'}|${selectedProfile?.updatedAt ?? ''}|${requiredPeriods.join(',')}`;
  if (currentKey !== syncedKey) {
    setSyncedKey(currentKey);
    setProfileName(selectedProfile?.name ?? 'Cấu hình tiết học');
    setRows(toEditableRows(selectedProfile?.periods ?? [], requiredPeriods));
  }
  const [genStart, setGenStart] = useState('07:00');
  const [genDuration, setGenDuration] = useState(50);
  const [genBreak, setGenBreak] = useState(10);

  const parsedPeriods = useMemo(() => {
    const defs: PeriodDefinition[] = [];
    const parseErrors: string[] = [];
    for (const r of rows) {
      if (!r.startStr.trim() && !r.endStr.trim()) continue;
      const start = hhmmToMinutes(r.startStr);
      const end = hhmmToMinutes(r.endStr);
      if (start === null || end === null) {
        parseErrors.push(`Tiết ${r.period}: Định dạng giờ phải là HH:mm (ví dụ 07:30).`);
        continue;
      }
      defs.push({ period: r.period, startMinute: start, endMinute: end });
    }
    const validation = validatePeriodProfile(defs, requiredPeriods);
    return {
      defs,
      errors: [...parseErrors, ...validation.errors],
      missingPeriods: validation.missingPeriods,
    };
  }, [rows, requiredPeriods]);

  const handleGenerateEvenly = () => {
    const startMin = hhmmToMinutes(genStart);
    if (startMin === null || genDuration <= 0 || genBreak < 0) {
      toast.error('Thông số tạo nhanh không hợp lệ.');
      return;
    }
    const targetNums =
      rows.length > 0 ? rows.map((r) => r.period) : Array.from({ length: 14 }, (_, i) => i + 1);
    let cursor = startMin;
    const nextRows: EditablePeriodRow[] = targetNums.map((period) => {
      const s = cursor;
      const e = s + genDuration;
      cursor = e + genBreak;
      return {
        period,
        startStr: minutesToHHmm(s),
        endStr: minutesToHHmm(e),
      };
    });
    setRows(nextRows);
  };

  const handleCreateNew = async () => {
    const id = `profile-${Date.now()}`;
    const newProfile: PeriodProfile = {
      id,
      name: `Bảng tiết học ${periodProfiles.length + 1}`,
      periods: [],
      updatedAt: new Date().toISOString(),
    };
    await savePeriodProfileItem(newProfile);
    await setActivePeriodProfile(id);
    toast.success('Đã tạo cấu hình bảng tiết mới.');
  };

  const handleSave = async () => {
    if (parsedPeriods.errors.length > 0) {
      toast.error('Vui lòng sửa các lỗi cấu hình tiết học trước khi lưu.');
      return;
    }
    const id = selectedProfile?.id ?? `profile-${Date.now()}`;
    await savePeriodProfileItem({
      id,
      name: profileName.trim() || 'Bảng tiết học',
      periods: parsedPeriods.defs,
      updatedAt: new Date().toISOString(),
    });
    await setActivePeriodProfile(id);
    toast.success('Đã lưu cấu hình giờ tiết học.');
  };

  return (
    <div className={styles.card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className={styles.cardTitle}>Bảng ánh xạ tiết học (Period Profile)</h2>
        <div className={styles.row}>
          {parsedPeriods.errors.length === 0 && rows.length > 0 ? (
            <Badge variant="success">Đầy đủ</Badge>
          ) : (
            <Badge variant="warning">Chưa đầy đủ</Badge>
          )}
          <Button size="sm" variant="secondary" onClick={() => void handleCreateNew()}>
            <Plus size={14} /> Tạo cấu hình mới
          </Button>
        </div>
      </div>

      <div className={`${styles.alert} ${styles.alertWarn}`}>
        Ứng dụng không tự suy đoán giờ học chính thức của trường. Vui lòng nhập giờ bắt đầu và kết
        thúc thực tế cho từng tiết học theo quy định của trường bạn.
      </div>

      <div className={styles.row}>
        <label style={{ fontSize: 12, fontWeight: 600 }}>Chọn cấu hình:</label>
        <select
          className={styles.input}
          value={selectedProfile?.id ?? ''}
          onChange={(e) => {
            if (e.target.value) void setActivePeriodProfile(e.target.value);
          }}
        >
          {periodProfiles.length === 0 ? <option value="">(Chưa lưu cấu hình nào)</option> : null}
          {periodProfiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <input
          className={styles.input}
          value={profileName}
          onChange={(e) => setProfileName(e.target.value)}
          placeholder="Tên cấu hình..."
          data-testid="period-profile-name-input"
        />

        {selectedProfile ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void deletePeriodProfileItem(selectedProfile.id)}
            title="Xóa cấu hình này"
          >
            <Trash2 size={14} color="#EF4444" />
          </Button>
        ) : null}
      </div>

      <div
        className={styles.row}
        style={{ padding: '10px', backgroundColor: '#F8FAFC', borderRadius: 6 }}
      >
        <span style={{ fontSize: 12, fontWeight: 600 }}>Điền nhanh theo công thức tùy chọn:</span>
        <label style={{ fontSize: 12 }}>
          Bắt đầu:{' '}
          <input
            className={styles.timeInput}
            value={genStart}
            onChange={(e) => setGenStart(e.target.value)}
            data-testid="period-gen-start"
          />
        </label>
        <label style={{ fontSize: 12 }}>
          Thời lượng (phút):{' '}
          <input
            type="number"
            className={styles.timeInput}
            value={genDuration}
            onChange={(e) => setGenDuration(Number(e.target.value))}
          />
        </label>
        <label style={{ fontSize: 12 }}>
          Giải lao (phút):{' '}
          <input
            type="number"
            className={styles.timeInput}
            value={genBreak}
            onChange={(e) => setGenBreak(Number(e.target.value))}
          />
        </label>
        <Button size="sm" variant="secondary" onClick={handleGenerateEvenly} data-testid="period-generate-btn">
          Áp dụng điền nhanh
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            const nextNum = rows.length > 0 ? Math.max(...rows.map((r) => r.period)) + 1 : 1;
            setRows([...rows, { period: nextNum, startStr: '', endStr: '' }]);
          }}
        >
          + Thêm tiết
        </Button>
      </div>

      <div className={styles.periodGrid}>
        {rows.map((row) => (
          <div key={row.period} className={styles.periodItem} data-testid={`period-row-${row.period}`}>
            <span className={styles.periodNum}>Tiết {row.period}</span>
            <input
              aria-label={`Giờ bắt đầu tiết ${row.period}`}
              className={styles.timeInput}
              placeholder="07:00"
              value={row.startStr}
              data-testid={`period-${row.period}-start`}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((item) =>
                    item.period === row.period ? { ...item, startStr: e.target.value } : item,
                  ),
                )
              }
            />
            <span>–</span>
            <input
              aria-label={`Giờ kết thúc tiết ${row.period}`}
              className={styles.timeInput}
              placeholder="07:50"
              value={row.endStr}
              data-testid={`period-${row.period}-end`}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((item) =>
                    item.period === row.period ? { ...item, endStr: e.target.value } : item,
                  ),
                )
              }
            />
          </div>
        ))}
      </div>

      {parsedPeriods.errors.length > 0 ? (
        <div className={`${styles.alert} ${styles.alertErr}`}>
          {parsedPeriods.errors.map((err, i) => (
            <div key={i}>• {err}</div>
          ))}
        </div>
      ) : null}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="primary" onClick={() => void handleSave()} data-testid="save-period-profile-btn">
          <Save size={15} /> Lưu bảng tiết học
        </Button>
      </div>
    </div>
  );
}
