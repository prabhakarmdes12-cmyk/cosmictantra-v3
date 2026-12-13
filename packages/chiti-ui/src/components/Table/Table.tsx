import React, { forwardRef } from 'react';
import styles from './Table.module.css';

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  striped?: boolean;
  hoverable?: boolean;
  stickyHeader?: boolean;
  wrapperClassName?: string;
}

export const Table = forwardRef<HTMLTableElement, TableProps>(({
  striped = false,
  hoverable = true,
  stickyHeader = false,
  className = '',
  wrapperClassName = '',
  children,
  ...props
}, ref) => {
  return (
    <div
      className={`${styles.tableWrapper} ${stickyHeader ? styles.stickyHeader : ''} ${wrapperClassName}`.trim()}
    >
      <table
        ref={ref}
        className={`${styles.table} ${striped ? styles.striped : ''} ${className}`.trim()}
        {...props}
      >
        {children}
      </table>
    </div>
  );
});

Table.displayName = 'ChitiTable';

/* ── Table Header (thead) ── */
export const TableHeader = forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <thead ref={ref} className={`${styles.thead} ${className}`.trim()} {...props}>
    {children}
  </thead>
));

TableHeader.displayName = 'ChitiTableHeader';

/* ── Table Body (tbody) ── */
export const TableBody = forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <tbody ref={ref} className={`${styles.tbody} ${className}`.trim()} {...props}>
    {children}
  </tbody>
));

TableBody.displayName = 'ChitiTableBody';

/* ── Table Row (tr) ── */
export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  hoverable?: boolean;
}

export const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(({
  hoverable = true,
  className = '',
  children,
  ...props
}, ref) => (
  <tr
    ref={ref}
    className={`${styles.tr} ${hoverable ? styles.tr_hoverable : ''} ${className}`.trim()}
    {...props}
  >
    {children}
  </tr>
));

TableRow.displayName = 'ChitiTableRow';

/* ── Table Head Cell (th) ── */
export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  sortDirection?: 'asc' | 'desc' | null;
  onSort?: () => void;
}

export const TableHead = forwardRef<HTMLTableCellElement, TableHeadProps>(({
  align = 'left',
  sortable = false,
  sortDirection = null,
  onSort,
  className = '',
  children,
  ...props
}, ref) => {
  const alignClass = styles[`align_${align}`];
  const isAriaSort = sortDirection === 'asc' ? 'ascending' : sortDirection === 'desc' ? 'descending' : 'none';

  return (
    <th
      ref={ref}
      aria-sort={sortable ? isAriaSort : undefined}
      className={`${styles.th} ${alignClass} ${sortable ? styles.th_sortable : ''} ${className}`.trim()}
      {...props}
    >
      {sortable ? (
        <button
          type="button"
          onClick={onSort}
          className={styles.sortContent}
          style={{ background: 'transparent', border: 0, color: 'inherit', font: 'inherit', textTransform: 'inherit', letterSpacing: 'inherit', cursor: 'pointer', padding: 0 }}
        >
          <span>{children}</span>
          <span
            className={`${styles.sortIcon} ${sortDirection ? styles.sortIcon_active : ''}`}
            aria-hidden="true"
          >
            {sortDirection === 'asc' ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="18 15 12 9 6 15" />
              </svg>
            ) : sortDirection === 'desc' ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m7 15 5 5 5-5" />
                <path d="m7 9 5-5 5 5" />
              </svg>
            )}
          </span>
        </button>
      ) : (
        children
      )}
    </th>
  );
});

TableHead.displayName = 'ChitiTableHead';

/* ── Table Data Cell (td) ── */
export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'center' | 'right';
}

export const TableCell = forwardRef<HTMLTableCellElement, TableCellProps>(({
  align = 'left',
  className = '',
  children,
  ...props
}, ref) => {
  const alignClass = styles[`align_${align}`];
  return (
    <td ref={ref} className={`${styles.td} ${alignClass} ${className}`.trim()} {...props}>
      {children}
    </td>
  );
});

TableCell.displayName = 'ChitiTableCell';

export const ChitiTable = Object.assign(Table, {
  Header: TableHeader,
  Body: TableBody,
  Row: TableRow,
  Head: TableHead,
  Cell: TableCell,
});

export default ChitiTable;
