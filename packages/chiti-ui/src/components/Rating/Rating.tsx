import React, { useState, forwardRef } from 'react';
import styles from './Rating.module.css';

export type RatingSize = 'sm' | 'md' | 'lg';

export interface RatingProps {
  value?: number;
  defaultValue?: number;
  max?: number;
  size?: RatingSize;
  readOnly?: boolean;
  disabled?: boolean;
  showScore?: boolean;
  reviewsCount?: number;
  onChange?: (value: number) => void;
  className?: string;
  name?: string;
}

export const ChitiRating = forwardRef<HTMLDivElement, RatingProps>(({
  value,
  defaultValue = 0,
  max = 5,
  size = 'md',
  readOnly = false,
  disabled = false,
  showScore = false,
  reviewsCount,
  onChange,
  className = '',
  name,
}, ref) => {
  const [internalValue, setInternalValue] = useState<number>(defaultValue);
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const currentValue = value !== undefined ? value : internalValue;
  const activeRating = hoverValue !== null ? hoverValue : currentValue;

  const handleClick = (starIndex: number) => {
    if (readOnly || disabled) return;
    if (value === undefined) {
      setInternalValue(starIndex);
    }
    onChange?.(starIndex);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, starIndex: number) => {
    if (readOnly || disabled) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(starIndex + 1, max);
      handleClick(next);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const prev = Math.max(starIndex - 1, 1);
      handleClick(prev);
    }
  };

  const sizeClass = styles[`size_${size}`];

  return (
    <div
      ref={ref}
      role={readOnly ? 'img' : 'radiogroup'}
      aria-label={readOnly ? `Rating: ${currentValue} out of ${max} stars` : 'Rating'}
      className={`${styles.container} ${sizeClass} ${className}`.trim()}
    >
      {name && <input type="hidden" name={name} value={currentValue} />}

      <div className={styles.starsGroup}>
        {Array.from({ length: max }, (_, index) => {
          const starNumber = index + 1;
          const isFilled = activeRating >= starNumber;
          const isInteractive = !readOnly && !disabled;

          return (
            <button
              key={starNumber}
              type="button"
              role={readOnly ? undefined : 'radio'}
              aria-checked={!readOnly ? currentValue === starNumber : undefined}
              aria-label={`${starNumber} star${starNumber === 1 ? '' : 's'}`}
              disabled={!isInteractive}
              tabIndex={isInteractive ? (currentValue === starNumber || (currentValue === 0 && starNumber === 1) ? 0 : -1) : -1}
              onClick={() => handleClick(starNumber)}
              onMouseEnter={() => isInteractive && setHoverValue(starNumber)}
              onMouseLeave={() => isInteractive && setHoverValue(null)}
              onKeyDown={(e) => handleKeyDown(e, starNumber)}
              className={styles.starButton}
            >
              <svg
                className={`${styles.starIcon} ${isFilled ? styles.starFilled : styles.starEmpty}`}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>
          );
        })}
      </div>

      {showScore && (
        <span className={styles.scoreLabel}>
          {currentValue.toFixed(1)}
        </span>
      )}

      {reviewsCount !== undefined && (
        <span className={styles.countLabel}>
          ({reviewsCount.toLocaleString()})
        </span>
      )}
    </div>
  );
});

ChitiRating.displayName = 'ChitiRating';

export default ChitiRating;
