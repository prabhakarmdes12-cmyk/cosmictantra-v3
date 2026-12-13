'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ChitiButton, type ChitiButtonSize, type ChitiButtonVariant } from '@chiti/ui';

export interface ChitiLinkButtonProps {
  href: string;
  variant?: ChitiButtonVariant;
  size?: ChitiButtonSize;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Accessible link-styled ChitiButton that renders a single semantic `<a>` element
 * (never nested `<button>` inside `<a>`) while keeping Next.js client navigation.
 */
export function ChitiLinkButton({
  href,
  variant = 'primary',
  size = 'md',
  className,
  style,
  children,
}: ChitiLinkButtonProps) {
  const router = useRouter();
  const AnchorButton = ChitiButton as React.ComponentType<any>;
  return (
    <AnchorButton
      as="a"
      href={href}
      variant={variant}
      size={size}
      className={className}
      style={style}
      onClick={(e: React.MouseEvent<HTMLElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        router.push(href);
      }}
    >
      {children}
    </AnchorButton>
  );
}
