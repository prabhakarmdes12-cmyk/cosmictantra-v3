import { HTMLAttributes, ReactNode } from 'react';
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
export declare const ChitiBadge: import('react').ForwardRefExoticComponent<ChitiBadgeProps & import('react').RefAttributes<HTMLSpanElement>>;
export default ChitiBadge;
