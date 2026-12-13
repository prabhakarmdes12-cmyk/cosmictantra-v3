import React, { useState, useRef, useEffect, cloneElement, isValidElement, forwardRef, useId } from 'react';
import styles from './Tooltip.module.css';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement<any>;
  placement?: TooltipPlacement;
  delay?: number;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export const ChitiTooltip = forwardRef<HTMLDivElement, TooltipProps>(({
  content,
  children,
  placement = 'top',
  delay = 150,
  disabled = false,
  id: customId,
  className = '',
}, ref) => {
  const generatedId = useId();
  const tooltipId = customId || `chiti-tooltip-${generatedId}`;

  const [isVisible, setIsVisible] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showTooltip = () => {
    if (disabled || !content) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delay);
  };

  const hideTooltip = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsVisible(false);
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isVisible) {
        hideTooltip();
      }
    };
    if (isVisible) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isVisible]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const placementClass = styles[`placement_${placement}`];

  // Attach event handlers to child element
  let triggerElement: React.ReactNode = children;
  if (isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    const existingProps = child.props || {};
    triggerElement = cloneElement(child, {
      'aria-describedby': isVisible ? tooltipId : existingProps['aria-describedby'],
      onMouseEnter: (e: React.MouseEvent) => {
        existingProps.onMouseEnter?.(e);
        showTooltip();
      },
      onMouseLeave: (e: React.MouseEvent) => {
        existingProps.onMouseLeave?.(e);
        hideTooltip();
      },
      onFocus: (e: React.FocusEvent) => {
        existingProps.onFocus?.(e);
        showTooltip();
      },
      onBlur: (e: React.FocusEvent) => {
        existingProps.onBlur?.(e);
        hideTooltip();
      },
    } as any);
  }

  return (
    <div
      ref={ref}
      className={`${styles.tooltipContainer} ${className}`.trim()}
    >
      {triggerElement}
      {isVisible && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`${styles.tooltip} ${placementClass}`}
        >
          {content}
        </div>
      )}
    </div>
  );
});

ChitiTooltip.displayName = 'ChitiTooltip';

export default ChitiTooltip;
