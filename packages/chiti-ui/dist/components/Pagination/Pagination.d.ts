import { default as React } from 'react';
export interface ChitiPaginationProps {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    siblingCount?: number;
    ariaLabel?: string;
    className?: string;
}
export declare const ChitiPagination: React.FC<ChitiPaginationProps>;
export default ChitiPagination;
