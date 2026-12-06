import type { ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import styles from './StateViews.module.scss';

export function LoadingState({ message = 'Đang tải dữ liệu...' }: { message?: string }) {
  return (
    <div className={styles.container} role="status">
      <Loader2 size={28} className={styles.spinner} />
      <p className={styles.description}>{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.container}>
      <Inbox size={32} className={styles.icon} />
      <h3 className={styles.title}>{title}</h3>
      {description ? <p className={styles.description}>{description}</p> : null}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Đã xảy ra lỗi',
  description,
  actions,
}: {
  title?: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.container} role="alert">
      <AlertCircle size={32} className={styles.errorIcon} />
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}
