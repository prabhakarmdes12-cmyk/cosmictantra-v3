import { useId, forwardRef, InputHTMLAttributes, ReactNode } from 'react';
import styles from './Input.module.css';

export type ChitiInputSize = 'sm' | 'md' | 'lg';

export interface ChitiInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Label text rendered above the input control */
  label?: ReactNode;
  /** Explanatory helper text rendered below the input */
  helperText?: ReactNode;
  /** Error message displayed when validation fails (sets aria-invalid and error border) */
  errorMessage?: ReactNode;
  /** Forces error border display even without an errorMessage string */
  error?: boolean;
  /** Size variant controlling height, padding, and font scale */
  size?: ChitiInputSize;
  /** Optional icon or decorative element positioned inside the left edge */
  leftIcon?: ReactNode;
  /** Optional icon or button positioned inside the right edge */
  rightIcon?: ReactNode;
  /** Callback fired when clicking the right icon slot (e.g. toggle password visibility) */
  onRightIconClick?: () => void;
  /** Additional CSS class applied to the outer container */
  containerClassName?: string;
}

/**
 * ChitiInput — Enterprise-Grade Accessible Form Input
 *
 * Implements WCAG 2.2 AA compliant form control with automatic label association,
 * dynamic aria-describedby binding, error alerting, and token-driven scales.
 */
export const ChitiInput = forwardRef<HTMLInputElement, ChitiInputProps>(
  (
    {
      id,
      label,
      helperText,
      errorMessage,
      error = false,
      size = 'md',
      leftIcon,
      rightIcon,
      onRightIconClick,
      className,
      containerClassName,
      disabled,
      required,
      ...restProps
    },
    ref
  ) => {
    // Generate unique accessible IDs if none are provided
    const generatedId = useId();
    const inputId = id || `chiti-input-${generatedId}`;
    const helperId = `${inputId}-helper`;
    const errorId = `${inputId}-error`;

    const hasError = Boolean(error || errorMessage);

    // Build aria-describedby referencing either error or helper
    const describedBy = [
      hasError && errorMessage ? errorId : null,
      helperText ? helperId : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined;

    const sizeClass = styles[`size_${size}`] || styles.size_md;

    return (
      <div className={`${styles.container} ${containerClassName || ''}`}>
        {label && (
          <label htmlFor={inputId} className={styles.label}>
            {label}
            {required && (
              <span className={styles.requiredIndicator} aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className={styles.controlWrapper}>
          {leftIcon && (
            <span className={`${styles.iconSlot} ${styles.iconSlot_left}`} aria-hidden="true">
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            required={required}
            aria-required={required ? 'true' : undefined}
            aria-invalid={hasError ? 'true' : undefined}
            aria-describedby={describedBy}
            className={`
              ${styles.input}
              ${sizeClass}
              ${leftIcon ? styles.withLeftIcon : ''}
              ${rightIcon ? styles.withRightIcon : ''}
              ${hasError ? styles.input_error : ''}
              ${disabled ? styles.input_disabled : ''}
              ${className || ''}
            `.trim()}
            {...restProps}
          />

          {rightIcon && (
            <span
              className={`
                ${styles.iconSlot} 
                ${styles.iconSlot_right} 
                ${onRightIconClick ? styles.iconSlot_interactive : ''}
              `.trim()}
              onClick={onRightIconClick}
              role={onRightIconClick ? 'button' : undefined}
              tabIndex={onRightIconClick ? 0 : undefined}
              onKeyDown={
                onRightIconClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onRightIconClick();
                      }
                    }
                  : undefined
              }
            >
              {rightIcon}
            </span>
          )}
        </div>

        {hasError && errorMessage ? (
          <div id={errorId} className={styles.errorMessage} role="alert" aria-live="assertive">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{errorMessage}</span>
          </div>
        ) : helperText ? (
          <div id={helperId} className={styles.helperText}>
            {helperText}
          </div>
        ) : null}
      </div>
    );
  }
);

ChitiInput.displayName = 'ChitiInput';
export default ChitiInput;
