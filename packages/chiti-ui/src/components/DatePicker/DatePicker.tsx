import { useState, useRef, useEffect, forwardRef, useId } from 'react';
import styles from './DatePicker.module.css';

export interface DatePickerProps {
  value?: Date | string;
  defaultValue?: Date | string;
  onChange?: (date: Date) => void;
  placeholder?: string;
  label?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  className?: string;
  id?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseDate(d?: Date | string): Date | null {
  if (!d) return null;
  const parsed = typeof d === 'string' ? new Date(d) : d;
  return isNaN(parsed.getTime()) ? null : parsed;
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const ChitiDatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(({
  value,
  defaultValue,
  onChange,
  placeholder = 'Select date...',
  label,
  minDate,
  maxDate,
  disabled = false,
  className = '',
  id: customId,
}, ref) => {
  const generatedId = useId();
  const pickerId = customId || `chiti-datepicker-${generatedId}`;

  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(parseDate(value || defaultValue));

  const initialViewDate = selectedDate || new Date();
  const [viewYear, setViewYear] = useState<number>(initialViewDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialViewDate.getMonth());

  const containerRef = useRef<HTMLDivElement>(null);

  // Sync external value
  useEffect(() => {
    if (value !== undefined) {
      const parsed = parseDate(value);
      setSelectedDate(parsed);
      if (parsed) {
        setViewYear(parsed.getFullYear());
        setViewMonth(parsed.getMonth());
      }
    }
  }, [value]);

  // Click outside + Escape listener
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const newDate = new Date(viewYear, viewMonth, day);
    if (minDate && newDate < minDate) return;
    if (maxDate && newDate > maxDate) return;
    if (value === undefined) {
      setSelectedDate(newDate);
    }
    onChange?.(newDate);
    setIsOpen(false);
  };

  // Calendar matrix calculations
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const today = new Date();
  const isCurrentMonthToday = today.getFullYear() === viewYear && today.getMonth() === viewMonth;

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`.trim()}>
      {label && <label htmlFor={pickerId} className={styles.label}>{label}</label>}

      {/* Trigger Button */}
      <button
        ref={ref}
        id={pickerId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        className={`${styles.trigger} ${isOpen ? styles.trigger_open : ''}`}
      >
        <span className={styles.triggerContent}>
          <span className={styles.calendarIcon} aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </span>
          {selectedDate ? (
            <span>{formatDate(selectedDate)}</span>
          ) : (
            <span className={styles.placeholder}>{placeholder}</span>
          )}
        </span>
        <span className={styles.calendarIcon} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>

      {/* Calendar Popover */}
      {isOpen && (
        <div className={styles.popover} role="dialog" aria-label="Calendar">
          {/* Month/Year Nav Header with direct year/month jump for DOB selection */}
          <div className={styles.navHeader}>
            <button
              type="button"
              aria-label="Previous month"
              onClick={handlePrevMonth}
              className={styles.navButton}
            >
              ←
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <select
                aria-label="Select month"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className={styles.selectJump}
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx}>{m.slice(0, 3)}</option>
                ))}
              </select>
              <select
                aria-label="Select year"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className={styles.selectJump}
              >
                {Array.from({ length: 141 }, (_, i) => 1910 + i).map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              aria-label="Next month"
              onClick={handleNextMonth}
              className={styles.navButton}
            >
              →
            </button>
          </div>

          {/* Weekday Row */}
          <div className={styles.weekdaysRow}>
            {WEEKDAYS.map(w => (
              <span key={w} className={styles.weekday}>{w}</span>
            ))}
          </div>

          {/* Days Grid */}
          <div className={styles.daysGrid} role="grid">
            {/* Prev month padding days */}
            {Array.from({ length: firstDayOfMonth }, (_, i) => {
              const d = daysInPrevMonth - firstDayOfMonth + i + 1;
              return (
                <div key={`prev-${d}`} className={`${styles.dayCell} ${styles.day_outside}`}>
                  {d}
                </div>
              );
            })}

            {/* Current month days */}
            {Array.from({ length: daysInCurrentMonth }, (_, i) => {
              const dayNum = i + 1;
              const cellDate = new Date(viewYear, viewMonth, dayNum);
              const isBeforeMin = minDate ? cellDate < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : false;
              const isAfterMax = maxDate ? cellDate > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()) : false;
              const isDayDisabled = isBeforeMin || isAfterMax;

              const isToday = isCurrentMonthToday && today.getDate() === dayNum;
              const isSelected =
                selectedDate &&
                selectedDate.getFullYear() === viewYear &&
                selectedDate.getMonth() === viewMonth &&
                selectedDate.getDate() === dayNum;

              return (
                <button
                  key={`cur-${dayNum}`}
                  type="button"
                  disabled={isDayDisabled}
                  onClick={() => !isDayDisabled && handleSelectDay(dayNum)}
                  className={`${styles.dayCell} ${isToday ? styles.day_today : ''} ${isSelected ? styles.day_selected : ''}`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});

ChitiDatePicker.displayName = 'ChitiDatePicker';

export default ChitiDatePicker;
