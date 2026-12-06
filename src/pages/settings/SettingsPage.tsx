import { DisplaySettings } from './DisplaySettings';
import { PeriodProfileEditor } from './PeriodProfileEditor';
import styles from './SettingsPage.module.scss';

export function SettingsPage() {
  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.title}>Cài đặt hệ thống</h1>
        <p className={styles.subtitle}>
          Cấu hình bảng ánh xạ giờ tiết học, bố cục lịch học kỳ và các thiết lập bảng dữ liệu.
        </p>
      </div>
      <PeriodProfileEditor />
      <DisplaySettings />
    </div>
  );
}
