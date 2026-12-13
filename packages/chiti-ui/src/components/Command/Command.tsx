import React, { useState, useEffect, useRef, useId, forwardRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './Command.module.css';

export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  onSelect?: () => void;
}

export interface CommandProps {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  placeholder?: string;
  emptyText?: string;
  className?: string;
  id?: string;
}

export const ChitiCommand = forwardRef<HTMLDivElement, CommandProps>(({
  open,
  onClose,
  items = [],
  placeholder = 'Type a command or search...',
  emptyText = 'No results found.',
  className = '',
  id: customId,
}, ref) => {
  const generatedId = useId();
  const paletteId = customId || `chiti-command-${generatedId}`;
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Filter items
  const filteredItems = items.filter(item => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      (item.group && item.group.toLowerCase().includes(q))
    );
  });

  // Group items by group name
  const groupedItems: { group: string; items: CommandItem[] }[] = [];
  filteredItems.forEach(item => {
    const grp = item.group || 'General';
    let existing = groupedItems.find(g => g.group === grp);
    if (!existing) {
      existing = { group: grp, items: [] };
      groupedItems.push(existing);
    }
    existing.items.push(item);
  });

  // Flat list for indexing
  const flatVisibleItems = groupedItems.flatMap(g => g.items);

  // Auto-focus input when opened
  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [open]);

  // Adjust selection if out of bounds
  useEffect(() => {
    if (selectedIndex >= flatVisibleItems.length) {
      setSelectedIndex(Math.max(0, flatVisibleItems.length - 1));
    }
  }, [flatVisibleItems.length, selectedIndex]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (flatVisibleItems.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + flatVisibleItems.length) % (flatVisibleItems.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = flatVisibleItems[selectedIndex];
      if (current) {
        current.onSelect?.();
        onClose();
      }
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!mounted || !open) return null;

  let runningIndex = 0;

  const content = (
    <div
      className={styles.backdrop}
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="presentation"
    >
      <div
        ref={ref}
        id={paletteId}
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        className={`${styles.palette} ${className}`.trim()}
      >
        {/* Search Row */}
        <div className={styles.searchRow}>
          <span className={styles.searchIcon} aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className={styles.input}
          />
          <kbd className={styles.escBadge} onClick={onClose}>ESC</kbd>
        </div>

        {/* Results List */}
        <div className={styles.resultsList} role="listbox">
          {flatVisibleItems.length === 0 ? (
            <div className={styles.empty}>{emptyText}</div>
          ) : (
            groupedItems.map(group => (
              <div key={group.group}>
                <div className={styles.groupLabel}>{group.group}</div>
                {group.items.map(item => {
                  const itemIndex = runningIndex++;
                  const isActive = itemIndex === selectedIndex;

                  return (
                    <div
                      key={item.id}
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        item.onSelect?.();
                        onClose();
                      }}
                      onMouseEnter={() => setSelectedIndex(itemIndex)}
                      className={`${styles.item} ${isActive ? styles.item_active : ''}`}
                    >
                      <div className={styles.itemLeft}>
                        {item.icon && <span className={styles.itemIcon}>{item.icon}</span>}
                        <span>{item.label}</span>
                      </div>
                      {item.shortcut && (
                        <span className={styles.itemShortcut}>{item.shortcut}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <div className={styles.footerTips}>
            <span><span className={styles.keyHint}>↑↓</span> Navigate</span>
            <span><span className={styles.keyHint}>↵</span> Select</span>
            <span><span className={styles.keyHint}>ESC</span> Close</span>
          </div>
          <span>Chiti Console Engine</span>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
});

ChitiCommand.displayName = 'ChitiCommand';

export default ChitiCommand;
