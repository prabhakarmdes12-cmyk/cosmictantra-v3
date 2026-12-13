import React, { useEffect, useRef, useState, useId, forwardRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './Drawer.module.css';

export type DrawerPlacement = 'bottom' | 'right' | 'left';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  placement?: DrawerPlacement;
  showHandle?: boolean;
  showClose?: boolean;
  preventCloseOnBackdropClick?: boolean;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(({
  open,
  onClose,
  placement = 'bottom',
  showHandle = true,
  preventCloseOnBackdropClick = false,
  children,
  className = '',
  id: customId,
}, ref) => {
  const generatedId = useId();
  const drawerId = customId || `chiti-drawer-${generatedId}`;
  const [mounted, setMounted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const internalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open && !isClosing) {
        handleClose();
      }
    };
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, isClosing]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 200);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !preventCloseOnBackdropClick) {
      handleClose();
    }
  };

  if (!mounted || (!open && !isClosing)) return null;

  const alignClass = styles[`align_${placement}`];
  const placementClass = styles[`placement_${placement}`];

  const content = (
    <div
      className={`${styles.backdrop} ${alignClass} ${isClosing ? styles.backdrop_closing : ''}`}
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        ref={ref || internalRef}
        id={drawerId}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={`${styles.drawer} ${placementClass} ${isClosing ? styles.closing : ''} ${className}`.trim()}
      >
        {placement === 'bottom' && showHandle && (
          <div className={styles.dragHandleContainer} aria-hidden="true">
            <div className={styles.dragHandle} />
          </div>
        )}
        {children}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
});

Drawer.displayName = 'ChitiDrawer';

/* ── Compound Subcomponents ── */
export interface DrawerHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  onClose?: () => void;
  showClose?: boolean;
}

export const DrawerHeader = forwardRef<HTMLDivElement, DrawerHeaderProps>(({
  onClose,
  showClose = true,
  className = '',
  children,
  ...props
}, ref) => (
  <div ref={ref} className={`${styles.header} ${className}`.trim()} {...props}>
    <div className={styles.titleGroup}>{children}</div>
    {showClose && onClose && (
      <button
        type="button"
        aria-label="Close drawer"
        onClick={onClose}
        className={styles.closeButton}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    )}
  </div>
));

DrawerHeader.displayName = 'ChitiDrawerHeader';

export const DrawerTitle = forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <h3 ref={ref} className={`${styles.title} ${className}`.trim()} {...props}>
    {children}
  </h3>
));

DrawerTitle.displayName = 'ChitiDrawerTitle';

export const DrawerDescription = forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <p ref={ref} className={`${styles.description} ${className}`.trim()} {...props}>
    {children}
  </p>
));

DrawerDescription.displayName = 'ChitiDrawerDescription';

export const DrawerBody = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <div ref={ref} className={`${styles.body} ${className}`.trim()} {...props}>
    {children}
  </div>
));

DrawerBody.displayName = 'ChitiDrawerBody';

export const DrawerFooter = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <div ref={ref} className={`${styles.footer} ${className}`.trim()} {...props}>
    {children}
  </div>
));

DrawerFooter.displayName = 'ChitiDrawerFooter';

export const ChitiDrawer = Object.assign(Drawer, {
  Header: DrawerHeader,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Body: DrawerBody,
  Footer: DrawerFooter,
});

export default ChitiDrawer;
