import { default as React } from 'react';
export type RatingSize = 'sm' | 'md' | 'lg';
export interface RatingProps {
    value?: number;
    defaultValue?: number;
    max?: number;
    size?: RatingSize;
    readOnly?: boolean;
    disabled?: boolean;
    showScore?: boolean;
    reviewsCount?: number;
    onChange?: (value: number) => void;
    className?: string;
    name?: string;
}
export declare const ChitiRating: React.ForwardRefExoticComponent<RatingProps & React.RefAttributes<HTMLDivElement>>;
export default ChitiRating;
