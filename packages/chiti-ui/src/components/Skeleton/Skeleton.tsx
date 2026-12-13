import React, { forwardRef } from 'react';
import styles from './Skeleton.module.css';

export type SkeletonVariant = 'text' | 'rectangular' | 'circular';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  animate?: boolean;
}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(({
  variant = 'rectangular',
  width,
  height,
  borderRadius,
  animate = true,
  className = '',
  style,
  ...props
}, ref) => {
  const inlineStyles: React.CSSProperties = {
    ...style,
    width: width !== undefined ? (typeof width === 'number' ? `${width}px` : width) : undefined,
    height: height !== undefined ? (typeof height === 'number' ? `${height}px` : height) : undefined,
    borderRadius: borderRadius !== undefined ? (typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius) : undefined,
  };

  const variantClass = styles[`variant_${variant}`];
  const animationClass = !animate ? styles.skeleton_noAnimation : '';

  return (
    <div
      ref={ref}
      role="status"
      aria-label="Loading content"
      aria-busy="true"
      style={inlineStyles}
      className={`${styles.skeleton} ${variantClass} ${animationClass} ${className}`.trim()}
      {...props}
    />
  );
});

Skeleton.displayName = 'ChitiSkeleton';

export const ChitiSkeleton = Skeleton;
export default Skeleton;
