import { default as React, ReactNode, HTMLAttributes, ElementType } from 'react';
export type ChitiCardVariant = 'default' | 'glass' | 'elevated' | 'outlined';
export type ChitiCardPadding = 'none' | 'sm' | 'md' | 'lg';
export interface ChitiCardProps extends HTMLAttributes<HTMLDivElement> {
    /** Visual presentation variant */
    variant?: ChitiCardVariant;
    /** Inner padding scale (overridden if using compound slots) */
    padding?: ChitiCardPadding;
    /** Enables hover elevation lift and border glow */
    hover?: boolean;
    /** Renders subtle decorative purple/cyan ambient glow in top-right corner */
    glow?: boolean;
    /** Enables interactive 3D perspective tilt following mouse movement */
    tilt?: boolean;
    /** Polymorphic component tag (div, section, article) */
    as?: ElementType;
    /** Card contents or compound subcomponents */
    children: ReactNode;
}
export interface ChitiCardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    title?: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    as?: ElementType;
    children?: ReactNode;
}
export interface ChitiCardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
    as?: ElementType;
    children: ReactNode;
}
export interface ChitiCardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
    as?: ElementType;
    children: ReactNode;
}
export interface ChitiCardBodyProps extends HTMLAttributes<HTMLDivElement> {
    as?: ElementType;
    children: ReactNode;
}
export interface ChitiCardFooterProps extends HTMLAttributes<HTMLDivElement> {
    as?: ElementType;
    children: ReactNode;
}
declare const CardHeader: React.FC<ChitiCardHeaderProps>;
declare const CardTitle: React.FC<ChitiCardTitleProps>;
declare const CardDescription: React.FC<ChitiCardDescriptionProps>;
declare const CardBody: React.FC<ChitiCardBodyProps>;
declare const CardFooter: React.FC<ChitiCardFooterProps>;
interface ChitiCardComponent extends React.ForwardRefExoticComponent<ChitiCardProps & React.RefAttributes<HTMLDivElement>> {
    Header: typeof CardHeader;
    Title: typeof CardTitle;
    Description: typeof CardDescription;
    Body: typeof CardBody;
    Footer: typeof CardFooter;
}
export declare const ChitiCard: ChitiCardComponent;
export default ChitiCard;
