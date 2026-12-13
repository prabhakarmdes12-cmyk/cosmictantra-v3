import { InputHTMLAttributes, ReactNode } from 'react';
export interface ChitiCheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    label?: ReactNode;
    description?: ReactNode;
    errorMessage?: ReactNode;
    containerClassName?: string;
}
export declare const ChitiCheckbox: import('react').ForwardRefExoticComponent<ChitiCheckboxProps & import('react').RefAttributes<HTMLInputElement>>;
export default ChitiCheckbox;
