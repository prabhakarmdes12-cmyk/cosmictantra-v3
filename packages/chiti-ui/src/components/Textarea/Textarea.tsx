'use client';

import { forwardRef, useId, TextareaHTMLAttributes, ReactNode } from 'react';
import styles from './Textarea.module.css';

export interface ChitiTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  error?: boolean;
  showCount?: boolean;
  containerClassName?: string;
}

export const ChitiTextarea = forwardRef<HTMLTextAreaElement, ChitiTextareaProps>(
  (
    {
      id,
      label,
      helperText,
      errorMessage,
      error = false,
      showCount = false,
      maxLength,
      value,
      defaultValue,
      className = '',
      containerClassName = '',
      required,
      disabled,
      ...restProps
    },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = id || `chiti-textarea-${generatedId}`;
    const helperId = `${textareaId}-helper`;
    const errorId = `${textareaId}-error`;
    const hasError = Boolean(error || errorMessage);

    const describedBy =
      [hasError && errorMessage ? errorId : null, helperText ? helperId : null]
        .filter(Boolean)
        .join(' ') || undefined;

    const currentLen =
      typeof value === 'string'
        ? value.length
        : typeof defaultValue === 'string'
          ? defaultValue.length
          : 0;

    return (
      <div className={`${styles.container} ${containerClassName}`.trim()}>
        {(label || showCount) && (
          <div className={styles.labelRow}>
            {label ? (
              <label htmlFor={textareaId} className={styles.label}>
                {label}
                {required && (
                  <span className={styles.requiredIndicator} aria-hidden="true">
                    *
                  </span>
                )}
              </label>
            ) : (
              <span />
            )}
            {showCount && (
              <span className={styles.counter}>
                {maxLength ? `${currentLen}/${maxLength}` : currentLen}
              </span>
            )}
          </div>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          aria-required={required ? 'true' : undefined}
          aria-invalid={hasError ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`${styles.textarea} ${hasError ? styles.textarea_error : ''} ${className}`.trim()}
          {...restProps}
        />

        {hasError && errorMessage && (
          <div id={errorId} role="alert" className={styles.errorMessage}>
            {errorMessage}
          </div>
        )}
        {helperText && (
          <div id={helperId} className={styles.helperText}>
            {helperText}
          </div>
        )}
      </div>
    );
  }
);

ChitiTextarea.displayName = 'ChitiTextarea';
export default ChitiTextarea;
