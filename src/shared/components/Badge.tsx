import type { HTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';
import styles from './Badge.module.scss';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  children: ReactNode;
}

export function Badge({ variant = 'neutral', children, className, ...rest }: BadgeProps) {
  return (
    <span className={clsx(styles.badge, styles[variant], className)} {...rest}>
      {children}
    </span>
  );
}
