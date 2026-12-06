import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import styles from './ScheduleGrid.module.scss';

export function GridZoomControl() {
  const zoomLevel = useUiStore((s) => s.zoomLevel);
  const setZoomLevel = useUiStore((s) => s.setZoomLevel);

  return (
    <div className={styles.controlsGroup}>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setZoomLevel(zoomLevel - 0.15)}
        title="Thu nhỏ"
        aria-label="Thu nhỏ lịch"
        data-testid="grid-zoom-out"
      >
        <ZoomOut size={13} />
      </Button>
      <span style={{ fontSize: 11, fontWeight: 600, minWidth: 38, textAlign: 'center' }}>
        {Math.round(zoomLevel * 100)}%
      </span>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setZoomLevel(zoomLevel + 0.15)}
        title="Phóng to"
        aria-label="Phóng to lịch"
        data-testid="grid-zoom-in"
      >
        <ZoomIn size={13} />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setZoomLevel(1)}
        title="Đặt lại thu phóng"
        aria-label="Đặt lại thu phóng"
        data-testid="grid-zoom-reset"
      >
        <RotateCcw size={13} />
      </Button>
    </div>
  );
}
