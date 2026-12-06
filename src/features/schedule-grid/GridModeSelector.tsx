import { clsx } from 'clsx';
import type { CalendarLayoutMode } from '../../domain/models';
import { useUiStore } from '../../stores/ui.store';
import styles from './ScheduleGrid.module.scss';

const MODES: { value: CalendarLayoutMode; label: string }[] = [
  { value: 'DOUBLE_ROW', label: '2 hàng' },
  { value: 'SINGLE_ROW', label: '1 hàng' },
  { value: 'AUTO_WRAP', label: 'Tự xuống hàng' },
];

export function GridModeSelector() {
  const mode = useUiStore((s) => s.calendarLayoutMode);
  const setMode = useUiStore((s) => s.setCalendarLayoutMode);

  return (
    <div className={styles.modeGroup} role="group" aria-label="Chế độ bố cục lịch">
      {MODES.map((m) => (
        <button
          key={m.value}
          type="button"
          className={clsx(styles.modeBtn, mode === m.value && styles.modeActive)}
          onClick={() => setMode(m.value)}
          data-testid={`grid-mode-${m.value}`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
