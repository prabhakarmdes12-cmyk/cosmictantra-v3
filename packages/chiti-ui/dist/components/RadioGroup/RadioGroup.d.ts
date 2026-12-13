import { default as React, ReactNode } from 'react';
export interface ChitiRadioOption {
    value: string;
    label: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
}
export interface ChitiRadioGroupProps {
    name?: string;
    label?: ReactNode;
    options: ChitiRadioOption[];
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    orientation?: 'vertical' | 'horizontal';
    errorMessage?: ReactNode;
    required?: boolean;
    disabled?: boolean;
    className?: string;
}
export declare const ChitiRadioGroup: React.FC<ChitiRadioGroupProps>;
export default ChitiRadioGroup;
