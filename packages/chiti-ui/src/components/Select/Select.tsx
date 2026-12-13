import React, { useState, useRef, useEffect, forwardRef, useId } from 'react';
import styles from './Select.module.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export type SelectSize = 'sm' | 'md' | 'lg';

export interface SelectProps {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  helperText?: string;
  error?: string;
  size?: SelectSize;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  className?: string;
}

export const ChitiSelect = forwardRef<HTMLButtonElement, SelectProps>(({
  options = [],
  value,
  defaultValue,
  onChange,
  placeholder = 'Select an option...',
  label,
  helperText,
  error,
  size = 'md',
  disabled = false,
  required = false,
  id: customId,
  name,
  className = '',
}, ref) => {
  const generatedId = useId();
  const selectId = customId || `chiti-select-${generatedId}`;
  const labelId = `${selectId}-label`;
  const listboxId = `${selectId}-listbox`;
  const helperId = `${selectId}-helper`;

  const [isOpen, setIsOpen] = useState(false);
  const [internalValue, setInternalValue] = useState<string>(defaultValue || '');
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  const selectedValue = value !== undefined ? value : internalValue;
  const selectedOption = options.find(opt => opt.value === selectedValue);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Sync focused index when opening
  useEffect(() => {
    if (isOpen) {
      const idx = options.findIndex(opt => opt.value === selectedValue);
      setFocusedIndex(idx >= 0 ? idx : 0);
    }
  }, [isOpen, selectedValue, options]);

  // Handle option select
  const handleSelect = (option: SelectOption) => {
    if (option.disabled || disabled) return;
    if (value === undefined) {
      setInternalValue(option.value);
    }
    onChange?.(option.value);
    setIsOpen(false);
  };

  // Keyboard navigation on trigger button
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape' || e.key === 'Tab') {
      setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      let next = focusedIndex + 1;
      while (next < options.length && options[next].disabled) {
        next++;
      }
      if (next < options.length) {
        setFocusedIndex(next);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      let prev = focusedIndex - 1;
      while (prev >= 0 && options[prev].disabled) {
        prev--;
      }
      if (prev >= 0) {
        setFocusedIndex(prev);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < options.length) {
        handleSelect(options[focusedIndex]);
      }
    }
  };

  const sizeClass = styles[`size_${size}`];
  const labelSizeClass = styles[`label_${size}`];

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`.trim()}>
      {/* Hidden input for native form submissions */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={selectedValue}
        />
      )}

      {/* Label */}
      {label && (
        <div className={styles.labelRow}>
          <label id={labelId} htmlFor={selectId} className={`${styles.label} ${labelSizeClass}`}>
            {label}
          </label>
          {required && (
            <span className={styles.requiredIndicator} aria-hidden="true">
              *
            </span>
          )}
        </div>
      )}

      {/* Trigger Button */}
      <button
        ref={ref}
        id={selectId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={error || helperText ? helperId : undefined}
        aria-invalid={Boolean(error)}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        onKeyDown={handleKeyDown}
        className={`${styles.trigger} ${sizeClass} ${isOpen ? styles.trigger_open : ''} ${error ? styles.trigger_error : ''}`.trim()}
      >
        <span className={styles.valueContainer}>
          {selectedOption ? (
            <>
              {selectedOption.icon && <span aria-hidden="true">{selectedOption.icon}</span>}
              <span>{selectedOption.label}</span>
            </>
          ) : (
            <span className={styles.placeholder}>{placeholder}</span>
          )}
        </span>
        <span className={`${styles.chevron} ${isOpen ? styles.chevron_rotated : ''}`} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>

      {/* Dropdown Listbox */}
      {isOpen && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-labelledby={label ? labelId : selectId}
          tabIndex={-1}
          className={styles.dropdown}
        >
          {options.map((option, index) => {
            const isSelected = option.value === selectedValue;
            const isFocused = index === focusedIndex;
            const optionId = `${selectId}-opt-${option.value}`;

            return (
              <li
                key={option.value}
                id={optionId}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled}
                onClick={() => handleSelect(option)}
                onMouseEnter={() => !option.disabled && setFocusedIndex(index)}
                className={`${styles.option} ${isSelected ? styles.option_selected : ''} ${isFocused ? styles.option_focused : ''} ${option.disabled ? styles.option_disabled : ''}`.trim()}
              >
                <span className={styles.optionContent}>
                  {option.icon && <span aria-hidden="true">{option.icon}</span>}
                  <span>{option.label}</span>
                </span>
                {isSelected && (
                  <span className={styles.checkIcon} aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Helper / Error Text */}
      {error ? (
        <p id={helperId} role="alert" className={styles.errorMessage}>
          <span aria-hidden="true">⚠</span> {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className={styles.helperText}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

ChitiSelect.displayName = 'ChitiSelect';

export default ChitiSelect;
