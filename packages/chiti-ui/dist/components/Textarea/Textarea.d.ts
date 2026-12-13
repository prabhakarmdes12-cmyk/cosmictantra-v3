import { TextareaHTMLAttributes, ReactNode } from 'react';
export interface ChitiTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: ReactNode;
    helperText?: ReactNode;
    errorMessage?: ReactNode;
    error?: boolean;
    showCount?: boolean;
    containerClassName?: string;
}
export declare const ChitiTextarea: import('react').ForwardRefExoticComponent<ChitiTextareaProps & import('react').RefAttributes<HTMLTextAreaElement>>;
export default ChitiTextarea;
