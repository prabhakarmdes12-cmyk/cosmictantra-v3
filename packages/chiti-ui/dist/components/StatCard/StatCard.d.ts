import { default as React, HTMLAttributes, ReactNode } from 'react';
export interface ChitiStatCardProps extends HTMLAttributes<HTMLDivElement> {
    label: ReactNode;
    value: ReactNode;
    icon?: ReactNode;
    delta?: ReactNode;
    trend?: 'up' | 'down' | 'neutral';
    helperText?: ReactNode;
}
export declare const ChitiStatCard: React.FC<ChitiStatCardProps>;
export default ChitiStatCard;
