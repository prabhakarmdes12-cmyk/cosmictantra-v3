import { default as React } from 'react';
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';
export interface TooltipProps {
    content: React.ReactNode;
    children: React.ReactElement<any>;
    placement?: TooltipPlacement;
    delay?: number;
    disabled?: boolean;
    id?: string;
    className?: string;
}
export declare const ChitiTooltip: React.ForwardRefExoticComponent<TooltipProps & React.RefAttributes<HTMLDivElement>>;
export default ChitiTooltip;
