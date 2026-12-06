import { useRef, type ReactNode } from 'react';
import { useUiStore } from '../../stores/ui.store';
import styles from './WorkspacePage.module.scss';

interface ResizablePanelProps {
  top: ReactNode;
  bottom: ReactNode;
}

export function ResizablePanel({ top, bottom }: ResizablePanelProps) {
  const splitRatio = useUiStore((s) => s.splitRatio);
  const setSplitRatio = useUiStore((s) => s.setSplitRatio);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleMouseDown = () => {
    const container = containerRef.current;
    if (!container) return;

    const onMove = (ev: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.height <= 0) return;
      const ratio = (ev.clientY - rect.top) / rect.height;
      setSplitRatio(ratio);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div ref={containerRef} className={styles.splitContainer}>
      <div className={styles.pane} style={{ flex: `0 0 ${splitRatio * 100}%` }}>
        {top}
      </div>
      <div
        className={styles.divider}
        role="separator"
        aria-orientation="horizontal"
        aria-label="Thay đổi tỷ lệ lịch và bảng học phần"
        onMouseDown={handleMouseDown}
        data-testid="workspace-resizable-divider"
      >
        <div className={styles.dividerHandle} />
      </div>
      <div className={styles.pane} style={{ flex: 1 }}>
        {bottom}
      </div>
    </div>
  );
}
