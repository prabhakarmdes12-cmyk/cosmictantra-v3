'use client';

import { forwardRef, useId, InputHTMLAttributes, ReactNode } from 'react';
import styles from './Checkbox.module.css';

export interface ChitiCheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: ReactNode;
  errorMessage?: ReactNode;
  containerClassName?: string;
}

export const ChitiCheckbox = forwardRef<HTMLInputElement, ChitiCheckboxProps>(
  (
    {
      id,
      label,
      description,
      errorMessage,
      disabled,
      required,
      className = '',
      containerClassName = '',
      ...restProps
    },
    ref
  ) => {
    const generatedId = useId();
    const checkboxId = id || `chiti-checkbox-${generatedId}`;
    const descId = `${checkboxId}-desc`;
    const errId = `${checkboxId}-err`;

    const describedBy =
      [errorMessage ? errId : null, description ? descId : null]
        .filter(Boolean)
        .join(' ') || undefined;

    return (
      <div className={`${styles.wrapper} ${containerClassName}`.trim()}>
        <label
          htmlFor={checkboxId}
          className={`${styles.label} ${disabled ? styles.label_disabled : ''}`.trim()}
        >
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            disabled={disabled}
            required={required}
            aria-invalid={errorMessage ? 'true' : undefined}
            aria-describedby={describedBy}
            className={`${styles.input} ${className}`.trim()}
            {...restProps}
          />
          {(label || description) && (
            <span className={styles.textGroup}>
              {label && <span className={styles.title}>{label}</span>}
              {description && (
                <span id={descId} className={styles.description}>
                  {description}
                </span>
              )}
            </span>
          )}
        </label>
        {errorMessage && (
          <div id={errId} role="alert" className={styles.errorMessage}>
            {errorMessage}
          </div>
        )}
      </div>
    );
  }
);

ChitiCheckbox.displayName = 'ChitiCheckbox';
export default ChitiCheckbox;
