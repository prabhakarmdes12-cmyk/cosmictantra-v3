import { InputHTMLAttributes, ReactNode } from 'react';
export type ChitiToggleSize = 'sm' | 'md' | 'lg';
export interface ChitiToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
    /** Size scale (sm: 36x20px, md: 44x24px, lg: 52x28px) */
    size?: ChitiToggleSize;
    /** Explicit controlled checked state */
    checked?: boolean;
    /** Uncontrolled initial state */
    defaultChecked?: boolean;
    /** Primary label text displayed next to the switch */
    label?: ReactNode;
    /** Secondary explanatory text below the label */
    description?: ReactNode;
    /** Callback fired when state toggles */
    onToggle?: (checked: boolean) => void;
    /** Native change handler wrapper */
    onChange?: (checked: boolean) => void;
}
/**
 * ChitiToggle — Accessible Switch / Hardware Toggle Component
 *
 * Implements WAI-ARIA switch pattern with spring physics transitions,
 * high-contrast focus rings, and automatic label / description associations.
 */
export declare const ChitiToggle: import('react').ForwardRefExoticComponent<ChitiToggleProps & import('react').RefAttributes<HTMLInputElement>>;
export default ChitiToggle;
