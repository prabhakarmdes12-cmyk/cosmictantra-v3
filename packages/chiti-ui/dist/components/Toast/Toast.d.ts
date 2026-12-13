import { default as React } from 'react';
export type ToastVariant = 'default' | 'success' | 'warning' | 'error' | 'info';
export type ToastPosition = 'top_right' | 'bottom_right' | 'top_left' | 'bottom_left' | 'top_center' | 'bottom_center';
export interface ToastItem {
    id: string;
    title: string;
    description?: string;
    variant?: ToastVariant;
    duration?: number;
    icon?: React.ReactNode;
}
export interface ToastContextValue {
    toast: (options: Omit<ToastItem, 'id'>) => string;
    dismiss: (id: string) => void;
    success: (title: string, description?: string) => string;
    error: (title: string, description?: string) => string;
    warning: (title: string, description?: string) => string;
    info: (title: string, description?: string) => string;
}
export declare function useToast(): ToastContextValue;
export interface ToastProviderProps {
    children: React.ReactNode;
    position?: ToastPosition;
}
export declare const ToastProvider: React.FC<ToastProviderProps>;
export declare const ChitiToast: {
    Provider: React.FC<ToastProviderProps>;
    useToast: typeof useToast;
};
export default ToastProvider;
