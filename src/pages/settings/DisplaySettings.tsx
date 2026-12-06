import { useState } from 'react';
import { toast } from 'sonner';
import type { CalendarLayoutMode } from '../../domain/models';
import { Button } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import styles from './SettingsPage.module.scss';

export function DisplaySettings() {
  const calendarLayoutMode = useUiStore((s) => s.calendarLayoutMode);
  const setCalendarLayoutMode = useUiStore((s) => s.setCalendarLayoutMode);
  const timeSeparatorHours = useUiStore((s) => s.timeSeparatorHours);
  const setTimeSeparatorHours = useUiStore((s) => s.setTimeSeparatorHours);
  const resetTableConfig = useUiStore((s) => s.resetTableConfig);

  const [sepInput, setSepInput] = useState(timeSeparatorHours.join(', '));

  const handleSaveSeparators = () => {
    const parsed = sepInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 7 && n <= 23);
    setTimeSeparatorHours(parsed);
    toast.success('Đã cập nhật các mốc phân cách thời gian.');
  };

  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>Cài đặt hiển thị Calendar & Bảng dữ liệu</h2>
      <div className={styles.row}>
        <label style={{ fontSize: 13, fontWeight: 500 }}>Chế độ bố cục Calendar mặc định:</label>
        <select
          className={styles.input}
          value={calendarLayoutMode}
          onChange={(e) => setCalendarLayoutMode(e.target.value as CalendarLayoutMode)}
        >
          <option value="DOUBLE_ROW">2 hàng tuần (DOUBLE_ROW)</option>
          <option value="SINGLE_ROW">1 hàng cuộn ngang (SINGLE_ROW)</option>
          <option value="AUTO_WRAP">Tự động xuống hàng (AUTO_WRAP)</option>
        </select>
      </div>

      <div className={styles.row}>
        <label style={{ fontSize: 13, fontWeight: 500 }}>
          Đường phân cách xanh dương (giờ, cách nhau bởi dấu phẩy):
        </label>
        <input
          className={styles.input}
          value={sepInput}
          onChange={(e) => setSepInput(e.target.value)}
          placeholder="12, 13, 18"
        />
        <Button size="sm" variant="secondary" onClick={handleSaveSeparators}>
          Áp dụng
        </Button>
      </div>

      <div className={styles.row}>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            resetTableConfig();
            toast.success('Đã khôi phục cấu hình cột bảng học phần về mặc định.');
          }}
        >
          Khôi phục cấu hình cột bảng học phần
        </Button>
      </div>
    </div>
  );
}
