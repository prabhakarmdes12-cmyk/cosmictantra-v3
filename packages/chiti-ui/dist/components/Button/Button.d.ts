import { default as React } from 'react';
export type ChitiButtonVariant = 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost' | 'cinematic' | 'glass' | 'saas' | 'error';
export type ChitiButtonSize = 'sm' | 'md' | 'lg';
export interface ChitiButtonBaseProps {
    /** Visual variant matching the Figma component set */
    variant?: ChitiButtonVariant;
    /** Size matching the Figma size scale */
    size?: ChitiButtonSize;
    /** Disables the button and shows a loading spinner */
    loading?: boolean;
    /** Plays Web Audio tick and navigator vibration on click */
    audioHapticTick?: boolean;
    /** Left icon element */
    leftIcon?: React.ReactNode;
    /** Right icon element */
    rightIcon?: React.ReactNode;
    /** Icon-only mode for circular/square action triggers */
    iconOnly?: boolean;
    /** Polymorphic element override, e.g. 'a' or Link */
    as?: React.ElementType;
}
export type ChitiButtonProps<E extends React.ElementType = 'button'> = ChitiButtonBaseProps & Omit<React.ComponentPropsWithRef<E>, keyof ChitiButtonBaseProps>;
/**
 * ChitiButton — Primary Interactive Action Trigger
 *
 * Implements the Chiti UDS v3 Definition of Done:
 * - 1-to-1 parity with Figma Button component set
 * - Token-driven CSS custom properties via Button.module.css
 * - Polymorphic 'as' prop support with ref-forwarding
 * - Accessible keyboard focus-visible indicator
 * - Motion sensitivity & Web Audio haptics
 */
export declare const ChitiButton: <E extends React.ElementType = "button">(props: ChitiButtonProps<E> & {
    ref?: React.Ref<any>;
}) => React.ReactElement | null;
