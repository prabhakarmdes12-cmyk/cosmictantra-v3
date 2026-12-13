import { default as React } from 'react';
export interface CommandItem {
    id: string;
    label: string;
    group?: string;
    icon?: React.ReactNode;
    shortcut?: string;
    onSelect?: () => void;
}
export interface CommandProps {
    open: boolean;
    onClose: () => void;
    items: CommandItem[];
    placeholder?: string;
    emptyText?: string;
    className?: string;
    id?: string;
}
export declare const ChitiCommand: React.ForwardRefExoticComponent<CommandProps & React.RefAttributes<HTMLDivElement>>;
export default ChitiCommand;
