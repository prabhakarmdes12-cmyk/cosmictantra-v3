import { forwardRef, useState, useId, InputHTMLAttributes, ReactNode, ChangeEvent } from 'react';
import styles from './Toggle.module.css';

export type ChitiToggleSize = 'sm' | 'md' | 'lg';

export interface ChitiToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
  /** Size scale (sm: 36x20px, md: 44x24px, lg: 52x28px) */
  size?: ChitiToggleSize;
  /** Explicit controlled checked state */
  checked?: boolean;
  /** Uncontrolled initial state */
  defaultChecked?: boolean;
  /** Primary label text displayed next to the switch */
  label?: ReactNode;
  /** Secondary explanatory text below the label */
  description?: ReactNode;
  /** Callback fired when state toggles */
  onToggle?: (checked: boolean) => void;
  /** Native change handler wrapper */
  onChange?: (checked: boolean) => void;
}

/**
 * ChitiToggle — Accessible Switch / Hardware Toggle Component
 *
 * Implements WAI-ARIA switch pattern with spring physics transitions,
 * high-contrast focus rings, and automatic label / description associations.
 */
export const ChitiToggle = forwardRef<HTMLInputElement, ChitiToggleProps>(
  (
    {
      size = 'md',
      checked: controlledChecked,
      defaultChecked = false,
      label,
      description,
      onToggle,
      onChange,
      disabled = false,
      className = '',
      id,
      ...props
    },
    ref
  ) => {
    const isControlled = controlledChecked !== undefined;
    const [internalChecked, setInternalChecked] = useState(defaultChecked);
    const isChecked = isControlled ? controlledChecked : internalChecked;

    const generatedId = useId();
    const toggleId = id || `chiti-toggle-${generatedId}`;
    const descId = `${toggleId}-desc`;

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      const nextChecked = e.target.checked;
      if (!isControlled) {
        setInternalChecked(nextChecked);
      }
      if (onToggle) onToggle(nextChecked);
      if (onChange) onChange(nextChecked);
    };

    const sizeClass = styles[`size_${size}`] || styles.size_md;

    return (
      <label
        htmlFor={toggleId}
        className={`
          ${styles.container}
          ${sizeClass}
          ${isChecked ? styles.checked : ''}
          ${disabled ? styles.container_disabled : ''}
          ${className}
        `.trim()}
      >
        <input
          ref={ref}
          id={toggleId}
          type="checkbox"
          role="switch"
          aria-checked={isChecked}
          aria-describedby={description ? descId : undefined}
          checked={isChecked}
          disabled={disabled}
          onChange={handleChange}
          className={styles.hiddenInput}
          {...props}
        />
        <span
          className={`
            ${styles.track}
            ${isChecked ? styles.track_checked : ''}
          `.trim()}
          aria-hidden="true"
        >
          <span className={styles.thumb} />
        </span>

        {(label || description) && (
          <div className={styles.textGroup}>
            {label && <span className={styles.label}>{label}</span>}
            {description && (
              <span id={descId} className={styles.description}>
                {description}
              </span>
            )}
          </div>
        )}
      </label>
    );
  }
);

ChitiToggle.displayName = 'ChitiToggle';
export default ChitiToggle;
