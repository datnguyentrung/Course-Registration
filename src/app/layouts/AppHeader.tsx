import { CalendarDays, Database, GitCompare, Layers, Settings, Upload } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { clsx } from 'clsx';
import { Badge, Button } from '../../shared/components';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import styles from './AppHeader.module.scss';

export function AppHeader() {
  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const setImportDialogOpen = useUiStore((s) => s.setImportDialogOpen);

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <NavLink to="/" className={styles.brand}>
          <CalendarDays size={18} />
          <span>Course Schedule Planner</span>
        </NavLink>

        <nav className={styles.nav} aria-label="Điều hướng chính">
          <NavLink
            to="/"
            end
            className={({ isActive }) => clsx(styles.navLink, isActive && styles.active)}
          >
            <CalendarDays size={15} />
            <span>Workspace</span>
          </NavLink>
          <NavLink
            to="/datasets"
            className={({ isActive }) => clsx(styles.navLink, isActive && styles.active)}
          >
            <Database size={15} />
            <span>Datasets</span>
          </NavLink>
          <NavLink
            to="/plans"
            end
            className={({ isActive }) => clsx(styles.navLink, isActive && styles.active)}
          >
            <Layers size={15} />
            <span>Phương án</span>
          </NavLink>
          <NavLink
            to="/plans/compare"
            className={({ isActive }) => clsx(styles.navLink, isActive && styles.active)}
          >
            <GitCompare size={15} />
            <span>So sánh</span>
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) => clsx(styles.navLink, isActive && styles.active)}
          >
            <Settings size={15} />
            <span>Cài đặt</span>
          </NavLink>
        </nav>
      </div>

      <div className={styles.right}>
        {activeDataset ? (
          <Badge variant="primary" data-testid="header-active-dataset">
            {activeDataset.dataset.semesterCode} · {activeDataset.dataset.name}
          </Badge>
        ) : (
          <Badge variant="neutral">Chưa chọn Dataset</Badge>
        )}
        <Button
          size="sm"
          variant="primary"
          onClick={() => setImportDialogOpen(true)}
          data-testid="header-import-btn"
        >
          <Upload size={14} /> Import JSON
        </Button>
      </div>
    </header>
  );
}
