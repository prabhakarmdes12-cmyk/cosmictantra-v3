import { default as React, HTMLAttributes, ReactNode } from 'react';
export type ChitiAlertVariant = 'info' | 'success' | 'warning' | 'error';
export interface ChitiAlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    variant?: ChitiAlertVariant;
    title?: ReactNode;
    description?: ReactNode;
    icon?: ReactNode;
    action?: ReactNode;
    onDismiss?: () => void;
    dismissLabel?: string;
}
export declare const ChitiAlert: React.FC<ChitiAlertProps>;
export default ChitiAlert;
