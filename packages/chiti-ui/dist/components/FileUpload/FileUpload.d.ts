import { default as React, ReactNode } from 'react';
export interface ChitiFileUploadProps {
    id?: string;
    label?: ReactNode;
    hint?: ReactNode;
    accept?: string;
    multiple?: boolean;
    maxSizeBytes?: number;
    disabled?: boolean;
    files?: File[];
    onFilesChange?: (files: File[]) => void;
    errorMessage?: ReactNode;
    className?: string;
}
export declare const ChitiFileUpload: React.FC<ChitiFileUploadProps>;
export default ChitiFileUpload;
