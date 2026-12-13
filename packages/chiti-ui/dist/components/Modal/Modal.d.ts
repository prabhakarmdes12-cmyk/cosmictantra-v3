import { default as React, ReactNode, HTMLAttributes } from 'react';
export type ChitiModalSize = 'sm' | 'md' | 'lg' | 'xl';
export interface ChitiModalProps {
    /** Controls open/closed visibility */
    open: boolean;
    /** Callback fired when user requests close (Escape, backdrop click, close button) */
    onClose: () => void;
    /** Size scale controlling dialog max-width */
    size?: ChitiModalSize;
    /** Prevents closing when clicking outside the dialog on the backdrop */
    preventCloseOnBackdropClick?: boolean;
    /** Modal content or compound subcomponents */
    children: ReactNode;
    /** Custom container class */
    className?: string;
}
export interface ChitiModalHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    title?: ReactNode;
    description?: ReactNode;
    onClose?: () => void;
    children?: ReactNode;
}
export interface ChitiModalBodyProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}
export interface ChitiModalFooterProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}
declare const ModalHeader: React.FC<ChitiModalHeaderProps>;
declare const ModalBody: React.FC<ChitiModalBodyProps>;
declare const ModalFooter: React.FC<ChitiModalFooterProps>;
interface ChitiModalComponent extends React.FC<ChitiModalProps> {
    Header: typeof ModalHeader;
    Body: typeof ModalBody;
    Footer: typeof ModalFooter;
}
export declare const ChitiModalRoot: React.FC<ChitiModalProps>;
export declare const ChitiModal: ChitiModalComponent;
export default ChitiModal;
