import React, { useState, forwardRef, Children, isValidElement, cloneElement } from 'react';
import styles from './Avatar.module.css';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'circle' | 'square';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  name?: string;
  size?: AvatarSize;
  shape?: AvatarShape;
  status?: AvatarStatus;
  color?: string;
}

function getInitials(name?: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(({
  src,
  alt,
  name,
  size = 'md',
  shape = 'circle',
  status,
  color,
  className = '',
  style,
  ...props
}, ref) => {
  const [imageError, setImageError] = useState(false);
  const initials = getInitials(name);
  const showImage = Boolean(src) && !imageError;

  const sizeClass = styles[`size_${size}`];
  const shapeClass = styles[`shape_${shape}`];
  const statusClass = status ? styles[`status_${status}`] : '';

  const inlineStyles: React.CSSProperties = {
    ...style,
    background: !showImage && color ? color : undefined,
  };

  return (
    <div
      ref={ref}
      role="img"
      aria-label={alt || name || 'User avatar'}
      style={inlineStyles}
      className={`${styles.avatar} ${sizeClass} ${shapeClass} ${className}`.trim()}
      {...props}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt || name || 'Avatar'}
          onError={() => setImageError(true)}
          className={styles.image}
        />
      ) : (
        <span className={styles.initials} aria-hidden="true">
          {initials || '?'}
        </span>
      )}

      {status && (
        <span
          className={`${styles.statusDot} ${statusClass}`}
          aria-label={`Status: ${status}`}
        />
      )}
    </div>
  );
});

Avatar.displayName = 'ChitiAvatar';

/* ── Avatar Group ── */
export interface AvatarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  max?: number;
  size?: AvatarSize;
  children: React.ReactNode;
}

export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(({
  max = 4,
  size = 'md',
  children,
  className = '',
  ...props
}, ref) => {
  const childArray = Children.toArray(children).filter(isValidElement);
  const totalCount = childArray.length;
  const visibleAvatars = childArray.slice(0, max);
  const overflowCount = totalCount - max;

  const sizeClass = styles[`size_${size}`];

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`Group of ${totalCount} users`}
      className={`${styles.group} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {visibleAvatars.map((child, index) =>
        cloneElement(child as React.ReactElement<AvatarProps>, {
          size,
          key: index,
        })
      )}

      {overflowCount > 0 && (
        <div
          role="img"
          aria-label={`${overflowCount} more users`}
          className={`${styles.avatar} ${sizeClass} ${styles.shape_circle} ${styles.overflowBadge}`}
        >
          +{overflowCount}
        </div>
      )}
    </div>
  );
});

AvatarGroup.displayName = 'ChitiAvatarGroup';

export const ChitiAvatar = Object.assign(Avatar, {
  Group: AvatarGroup,
});

export default ChitiAvatar;
