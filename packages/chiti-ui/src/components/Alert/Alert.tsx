'use client';

import React, { HTMLAttributes, ReactNode } from 'react';
import styles from './Alert.module.css';

export type ChitiAlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface ChitiAlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  variant?: ChitiAlertVariant;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

export const ChitiAlert: React.FC<ChitiAlertProps> = ({
  variant = 'info',
  title,
  description,
  icon,
  action,
  onDismiss,
  dismissLabel = 'Dismiss alert',
  children,
  className = '',
  ...restProps
}) => {
  const role = variant === 'error' || variant === 'warning' ? 'alert' : 'status';

  return (
    <div
      role={role}
      className={`${styles.alert} ${styles[variant]} ${className}`.trim()}
      {...restProps}
    >
      <div className={styles.body}>
        {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
        <div className={styles.content}>
          {title && <div className={styles.title}>{title}</div>}
          {(description || children) && (
            <div className={styles.description}>{description || children}</div>
          )}
        </div>
      </div>

      {(action || onDismiss) && (
        <div className={styles.actions}>
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={dismissLabel}
              className={styles.dismiss}
            >
              ×
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ChitiAlert;
