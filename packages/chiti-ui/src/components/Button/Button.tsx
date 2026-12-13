import React, { forwardRef } from 'react';
import { useHaptic } from '../../hooks/useHaptic';
import styles from './Button.module.css';

export type ChitiButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'destructive'
  | 'ghost'
  // Backward-compatible aliases from v1.0.0
  | 'cinematic'
  | 'glass'
  | 'saas'
  | 'error';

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

export type ChitiButtonProps<E extends React.ElementType = 'button'> = ChitiButtonBaseProps &
  Omit<React.ComponentPropsWithRef<E>, keyof ChitiButtonBaseProps>;

/**
 * Normalizes legacy variant aliases to canonical Figma variants
 */
function normalizeVariant(variant: ChitiButtonVariant = 'primary'): string {
  switch (variant) {
    case 'cinematic':
      return 'primary';
    case 'glass':
    case 'saas':
      return 'secondary';
    case 'error':
      return 'destructive';
    default:
      return variant;
  }
}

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
export const ChitiButton = forwardRef(function ChitiButton<E extends React.ElementType = 'button'>(
  {
    as,
    variant = 'primary',
    size = 'md',
    loading = false,
    audioHapticTick = true,
    leftIcon,
    rightIcon,
    iconOnly = false,
    disabled = false,
    children,
    className = '',
    onClick,
    ...props
  }: ChitiButtonProps<E>,
  ref: React.Ref<any>
) {
  const Component = as || 'button';
  const { playPremiumTick } = useHaptic();

  const canonicalVariant = normalizeVariant(variant);
  const variantClass = styles[`variant_${canonicalVariant}`] || styles.variant_primary;
  const sizeClass = styles[`size_${size}`] || styles.size_md;
  const iconOnlyClass = iconOnly ? styles.iconOnly : '';

  const buttonClasses = [
    styles.button,
    variantClass,
    sizeClass,
    iconOnlyClass,
    className
  ]
    .filter(Boolean)
    .join(' ');

  const handleInteraction = (e: React.MouseEvent<any>) => {
    if (audioHapticTick && !disabled && !loading) {
      playPremiumTick();
    }
    if (onClick) {
      onClick(e);
    }
  };

  const isNativeButton = Component === 'button';
  const buttonProps = isNativeButton
    ? {
        type: (props as any).type || 'button',
        disabled: disabled || loading,
      }
    : {
        ...(Component === 'a' ? {} : { role: 'button' }),
        'aria-disabled': disabled || loading ? true : undefined,
      };

  return (
    <Component
      ref={ref}
      className={buttonClasses}
      onClick={handleInteraction}
      aria-busy={loading ? true : undefined}
      {...buttonProps}
      {...props}
    >
      {loading ? (
        <span className={styles.spinner} aria-hidden="true" />
      ) : (
        leftIcon && <span className={styles.iconSlot}>{leftIcon}</span>
      )}
      {children}
      {!loading && rightIcon && <span className={styles.iconSlot}>{rightIcon}</span>}
    </Component>
  );
}) as <E extends React.ElementType = 'button'>(
  props: ChitiButtonProps<E> & { ref?: React.Ref<any> }
) => React.ReactElement | null;
