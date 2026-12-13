'use client';

import React from 'react';
import styles from './Pagination.module.css';

export interface ChitiPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  ariaLabel?: string;
  className?: string;
}

function getPageItems(page: number, totalPages: number, siblingCount: number): Array<number | 'ellipsis'> {
  if (totalPages <= 5 + siblingCount * 2) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const left = Math.max(2, page - siblingCount);
  const right = Math.min(totalPages - 1, page + siblingCount);
  const items: Array<number | 'ellipsis'> = [1];
  if (left > 2) items.push('ellipsis');
  for (let p = left; p <= right; p += 1) items.push(p);
  if (right < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);
  return items;
}

export const ChitiPagination: React.FC<ChitiPaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  ariaLabel = 'Pagination',
  className = '',
}) => {
  if (totalPages <= 1) return null;
  const items = getPageItems(page, totalPages, siblingCount);

  return (
    <nav aria-label={ariaLabel} className={`${styles.nav} ${className}`.trim()}>
      <button
        type="button"
        className={styles.button}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        Prev
      </button>

      {items.map((item, idx) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${idx}`} className={styles.ellipsis} aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-current={item === page ? 'page' : undefined}
            aria-label={`Page ${item}`}
            className={`${styles.button} ${item === page ? styles.button_active : ''}`.trim()}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        className={styles.button}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        Next
      </button>
    </nav>
  );
};

export default ChitiPagination;
