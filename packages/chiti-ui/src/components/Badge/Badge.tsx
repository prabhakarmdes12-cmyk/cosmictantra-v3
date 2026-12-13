import { HTMLAttributes, ReactNode, forwardRef } from 'react';
import styles from './Badge.module.css';

export type ChitiBadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'brand';
export type ChitiBadgeSize = 'sm' | 'md';

export interface ChitiBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Visual status variant */
  variant?: ChitiBadgeVariant;
  /** Size scale (sm: 20px, md: 24px) */
  size?: ChitiBadgeSize;
  /** Renders a colored status indicator dot before children */
  dot?: boolean;
  /** Enables breathing pulse animation on the dot indicator */
  pulse?: boolean;
  /** Optional custom icon slot */
  icon?: ReactNode;
  /** Badge text or inner content */
  children: ReactNode;
}

/**
 * ChitiBadge — Production Status Indicator Component
 *
 * Implements WCAG AA compliant visual indicators with semantic token bindings,
 * customizable status dots, and live pulse animations.
 */
export const ChitiBadge = forwardRef<HTMLSpanElement, ChitiBadgeProps>(
  (
    {
      variant = 'default',
      size = 'md',
      dot = false,
      pulse = false,
      icon,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    // Backward compatibility for legacy 'warn' prop
    const resolvedVariant = (variant as string) === 'warn' ? 'warning' : variant;

    const variantClass = styles[`variant_${resolvedVariant}`] || styles.variant_default;
    const sizeClass = styles[`size_${size}`] || styles.size_md;
    const dotVariantClass = styles[`dot_${resolvedVariant}`] || styles.dot_default;

    return (
      <span
        ref={ref}
        className={`
          ${styles.badge}
          ${variantClass}
          ${sizeClass}
          ${className}
        `.trim()}
        {...props}
      >
        {dot && (
          <span
            className={`
              ${styles.dot}
              ${dotVariantClass}
              ${pulse ? styles.pulse : ''}
            `.trim()}
            aria-hidden="true"
          />
        )}
        {icon && <span aria-hidden="true">{icon}</span>}
        <span>{children}</span>
      </span>
    );
  }
);

ChitiBadge.displayName = 'ChitiBadge';
export default ChitiBadge;
