import React, { useEffect, useRef, useId, ReactNode, HTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import styles from './Modal.module.css';

export type ChitiModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ChitiModalProps {
  /** Controls open/closed visibility */
  open: boolean;
  /** Callback fired when user requests close (Escape, backdrop click, close button) */
  onClose: () => void;
  /** Size scale controlling dialog max-width */
  size?: ChitiModalSize;
  /** Prevents closing when clicking outside the dialog on the backdrop */
  preventCloseOnBackdropClick?: boolean;
  /** Modal content or compound subcomponents */
  children: ReactNode;
  /** Custom container class */
  className?: string;
}

export interface ChitiModalHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  description?: ReactNode;
  onClose?: () => void;
  children?: ReactNode;
}

export interface ChitiModalBodyProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export interface ChitiModalFooterProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

// ─────────────────────────────────────────────────────────────
// Compound Subcomponents
// ─────────────────────────────────────────────────────────────

const ModalHeader: React.FC<ChitiModalHeaderProps> = ({
  title,
  description,
  onClose,
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`${styles.header} ${className}`} {...props}>
      {children ? (
        children
      ) : (
        <>
          <div className={styles.headerContent}>
            {title && (typeof title === 'string' ? <h3 className={styles.title}>{title}</h3> : title)}
            {description && (typeof description === 'string' ? <p className={styles.description}>{description}</p> : description)}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className={styles.closeButton}
              aria-label="Close dialog"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </>
      )}
    </div>
  );
};

const ModalBody: React.FC<ChitiModalBodyProps> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`${styles.body} ${className}`} {...props}>
      {children}
    </div>
  );
};

const ModalFooter: React.FC<ChitiModalFooterProps> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`${styles.footer} ${className}`} {...props}>
      {children}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Root Modal Component with WAI-ARIA Focus Trap
// ─────────────────────────────────────────────────────────────

interface ChitiModalComponent extends React.FC<ChitiModalProps> {
  Header: typeof ModalHeader;
  Body: typeof ModalBody;
  Footer: typeof ModalFooter;
}

export const ChitiModalRoot: React.FC<ChitiModalProps> = ({
  open,
  onClose,
  size = 'md',
  preventCloseOnBackdropClick = false,
  className = '',
  children,
}) => {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();

  // 1. Lock Background Body Scroll & Restore Trigger Focus on Close
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open]);

  // 2. Keyboard Focus Trap & Escape Handler
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        const dialog = modalRef.current;
        if (!dialog) return;

        const focusableElements = dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // 3. Auto Focus First Interactive Element
  useEffect(() => {
    if (open && modalRef.current) {
      const focusable = modalRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable) {
        focusable.focus();
      }
    }
  }, [open]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (preventCloseOnBackdropClick) return;
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!open) return null;

  const sizeClass = styles[`size_${size}`] || styles.size_md;

  const modalContent = (
    <div
      className={styles.backdrop}
      onClick={handleBackdropClick}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className={`${styles.modal} ${sizeClass} ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );

  // Render via portal in browser, fallback inline for SSR
  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
};

ChitiModalRoot.displayName = 'ChitiModal';

export const ChitiModal = ChitiModalRoot as ChitiModalComponent;
ChitiModal.Header = ModalHeader;
ChitiModal.Body = ModalBody;
ChitiModal.Footer = ModalFooter;

export default ChitiModal;
