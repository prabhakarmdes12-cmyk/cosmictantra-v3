'use client';

import React, { HTMLAttributes, ReactNode } from 'react';
import styles from './StatCard.module.css';

export interface ChitiStatCardProps extends HTMLAttributes<HTMLDivElement> {
  label: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  delta?: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  helperText?: ReactNode;
}

export const ChitiStatCard: React.FC<ChitiStatCardProps> = ({
  label,
  value,
  icon,
  delta,
  trend = 'neutral',
  helperText,
  className = '',
  ...restProps
}) => {
  const deltaClass =
    trend === 'up'
      ? styles.delta_up
      : trend === 'down'
        ? styles.delta_down
        : styles.delta_neutral;

  return (
    <div className={`${styles.card} ${className}`.trim()} {...restProps}>
      <div className={styles.topRow}>
        <span className={styles.label}>{label}</span>
        {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      </div>
      <div className={styles.value}>{value}</div>
      {(delta || helperText) && (
        <div className={styles.footer}>
          {delta && <span className={deltaClass}>{delta}</span>}
          {helperText && <span>{helperText}</span>}
        </div>
      )}
    </div>
  );
};

export default ChitiStatCard;
