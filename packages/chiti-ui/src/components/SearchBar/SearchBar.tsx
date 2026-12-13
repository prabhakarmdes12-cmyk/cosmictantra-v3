import React, { useState, useRef, forwardRef } from 'react';
import styles from './SearchBar.module.css';

export type SearchBarSize = 'sm' | 'md' | 'lg';

export interface SearchBarProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: SearchBarSize;
  loading?: boolean;
  shortcut?: string;
  onClear?: () => void;
  onVoiceClick?: () => void;
  containerClassName?: string;
}

export const ChitiSearchBar = forwardRef<HTMLInputElement, SearchBarProps>(({
  size = 'md',
  loading = false,
  shortcut,
  value,
  defaultValue,
  onChange,
  onClear,
  onVoiceClick,
  placeholder = 'Search anything...',
  containerClassName = '',
  className = '',
  ...props
}, ref) => {
  const [internalValue, setInternalValue] = useState<string>(defaultValue ? String(defaultValue) : '');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentValue = value !== undefined ? String(value) : internalValue;
  const hasValue = currentValue.length > 0;

  const setMergedRef = (el: HTMLInputElement | null) => {
    inputRef.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = el;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (value === undefined) {
      setInternalValue(e.target.value);
    }
    onChange?.(e);
  };

  const handleClear = () => {
    if (value === undefined) {
      setInternalValue('');
    }
    onClear?.();
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && hasValue) {
      e.preventDefault();
      handleClear();
    }
    props.onKeyDown?.(e);
  };

  const sizeClass = styles[`size_${size}`];

  return (
    <div className={`${styles.container} ${sizeClass} ${containerClassName}`.trim()}>
      <span className={styles.searchIcon} aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </span>

      <input
        ref={setMergedRef}
        type="search"
        role="searchbox"
        value={currentValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`${styles.input} ${className}`.trim()}
        {...props}
      />

      <div className={styles.actionsGroup}>
        {loading && <div className={styles.loadingSpinner} aria-label="Searching..." />}

        {hasValue && (
          <button
            type="button"
            aria-label="Clear search query"
            onClick={handleClear}
            className={styles.clearButton}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}

        {onVoiceClick && (
          <button
            type="button"
            aria-label="Voice search"
            onClick={onVoiceClick}
            className={styles.voiceButton}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          </button>
        )}

        {shortcut && !hasValue && (
          <kbd className={styles.shortcutBadge} aria-hidden="true">
            {shortcut}
          </kbd>
        )}
      </div>
    </div>
  );
});

ChitiSearchBar.displayName = 'ChitiSearchBar';

export default ChitiSearchBar;
