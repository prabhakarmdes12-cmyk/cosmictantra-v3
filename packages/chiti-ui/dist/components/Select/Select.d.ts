import { default as React } from 'react';
export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
    icon?: React.ReactNode;
}
export type SelectSize = 'sm' | 'md' | 'lg';
export interface SelectProps {
    options: SelectOption[];
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    placeholder?: string;
    label?: string;
    helperText?: string;
    error?: string;
    size?: SelectSize;
    disabled?: boolean;
    required?: boolean;
    id?: string;
    name?: string;
    className?: string;
}
export declare const ChitiSelect: React.ForwardRefExoticComponent<SelectProps & React.RefAttributes<HTMLButtonElement>>;
export default ChitiSelect;
