import { default as React } from 'react';
export type SearchBarSize = 'sm' | 'md' | 'lg';
export interface SearchBarProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
    size?: SearchBarSize;
    loading?: boolean;
    shortcut?: string;
    onClear?: () => void;
    onVoiceClick?: () => void;
    containerClassName?: string;
}
export declare const ChitiSearchBar: React.ForwardRefExoticComponent<SearchBarProps & React.RefAttributes<HTMLInputElement>>;
export default ChitiSearchBar;
