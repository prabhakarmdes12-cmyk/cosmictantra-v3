import { InputHTMLAttributes, ReactNode } from 'react';
export type ChitiInputSize = 'sm' | 'md' | 'lg';
export interface ChitiInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
    /** Label text rendered above the input control */
    label?: ReactNode;
    /** Explanatory helper text rendered below the input */
    helperText?: ReactNode;
    /** Error message displayed when validation fails (sets aria-invalid and error border) */
    errorMessage?: ReactNode;
    /** Forces error border display even without an errorMessage string */
    error?: boolean;
    /** Size variant controlling height, padding, and font scale */
    size?: ChitiInputSize;
    /** Optional icon or decorative element positioned inside the left edge */
    leftIcon?: ReactNode;
    /** Optional icon or button positioned inside the right edge */
    rightIcon?: ReactNode;
    /** Callback fired when clicking the right icon slot (e.g. toggle password visibility) */
    onRightIconClick?: () => void;
    /** Additional CSS class applied to the outer container */
    containerClassName?: string;
}
/**
 * ChitiInput — Enterprise-Grade Accessible Form Input
 *
 * Implements WCAG 2.2 AA compliant form control with automatic label association,
 * dynamic aria-describedby binding, error alerting, and token-driven scales.
 */
export declare const ChitiInput: import('react').ForwardRefExoticComponent<ChitiInputProps & import('react').RefAttributes<HTMLInputElement>>;
export default ChitiInput;
