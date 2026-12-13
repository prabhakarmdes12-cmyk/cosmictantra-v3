import React, { forwardRef, useRef, useState, useCallback, ReactNode, HTMLAttributes, ElementType } from 'react';
import styles from './ChitiCard.module.css';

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

// ─────────────────────────────────────────────────────────────
// Compound Subcomponents
// ─────────────────────────────────────────────────────────────

const CardHeader: React.FC<ChitiCardHeaderProps> = ({
  title,
  description,
  action,
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  return (
    <Component className={`${styles.header} ${className}`} {...props}>
      {children ? (
        children
      ) : (
        <>
          <div className={styles.headerTextGroup}>
            {title && (typeof title === 'string' ? <h3 className={styles.title}>{title}</h3> : title)}
            {description && (typeof description === 'string' ? <p className={styles.description}>{description}</p> : description)}
          </div>
          {action && <div className={styles.headerAction}>{action}</div>}
        </>
      )}
    </Component>
  );
};

const CardTitle: React.FC<ChitiCardTitleProps> = ({
  children,
  className = '',
  as: Component = 'h3',
  ...props
}) => {
  return (
    <Component className={`${styles.title} ${className}`} {...props}>
      {children}
    </Component>
  );
};

const CardDescription: React.FC<ChitiCardDescriptionProps> = ({
  children,
  className = '',
  as: Component = 'p',
  ...props
}) => {
  return (
    <Component className={`${styles.description} ${className}`} {...props}>
      {children}
    </Component>
  );
};

const CardBody: React.FC<ChitiCardBodyProps> = ({
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  return (
    <Component className={`${styles.body} ${className}`} {...props}>
      {children}
    </Component>
  );
};

const CardFooter: React.FC<ChitiCardFooterProps> = ({
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  return (
    <Component className={`${styles.footer} ${className}`} {...props}>
      {children}
    </Component>
  );
};

// ─────────────────────────────────────────────────────────────
// Root Card Component with 3D Tilt Logic
// ─────────────────────────────────────────────────────────────

interface ChitiCardComponent extends React.ForwardRefExoticComponent<ChitiCardProps & React.RefAttributes<HTMLDivElement>> {
  Header: typeof CardHeader;
  Title: typeof CardTitle;
  Description: typeof CardDescription;
  Body: typeof CardBody;
  Footer: typeof CardFooter;
}

const ChitiCardRoot = forwardRef<HTMLDivElement, ChitiCardProps>(
  (
    {
      variant = 'default',
      padding = 'md',
      hover = false,
      glow = false,
      tilt = false,
      as: Component = 'div',
      className = '',
      children,
      style = {},
      onMouseMove,
      onMouseLeave,
      ...props
    },
    ref
  ) => {
    const internalRef = useRef<HTMLDivElement | null>(null);
    const [tiltTransform, setTiltTransform] = useState('');

    const handleMouseMove = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (!tilt) return;
        const card = internalRef.current;
        if (!card) return;

        // Respect prefers-reduced-motion
        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          return;
        }

        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -7; // max 7 deg rotation
        const rotateY = ((x - centerX) / centerX) * 7;

        setTiltTransform(`perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.01, 1.01, 1.01)`);
        if (onMouseMove) onMouseMove(e);
      },
      [tilt, onMouseMove]
    );

    const handleMouseLeave = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (tilt) {
          setTiltTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
        }
        if (onMouseLeave) onMouseLeave(e);
      },
      [tilt, onMouseLeave]
    );

    const variantClass = styles[`variant_${variant}`] || styles.variant_default;
    const paddingClass = styles[`padding_${padding}`] || styles.padding_md;

    // Combine forwarded ref with internal ref
    const setRefs = useCallback(
      (node: HTMLDivElement | null) => {
        internalRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [ref]
    );

    return (
      <Component
        ref={setRefs}
        className={`
          ${styles.card}
          ${variantClass}
          ${paddingClass}
          ${hover ? styles.hoverable : ''}
          ${glow ? styles.glow : ''}
          ${tilt ? styles.tiltable : ''}
          ${className}
        `.trim()}
        style={{
          ...style,
          ...(tilt && tiltTransform ? { transform: tiltTransform } : {}),
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

ChitiCardRoot.displayName = 'ChitiCard';

export const ChitiCard = ChitiCardRoot as ChitiCardComponent;
ChitiCard.Header = CardHeader;
ChitiCard.Title = CardTitle;
ChitiCard.Description = CardDescription;
ChitiCard.Body = CardBody;
ChitiCard.Footer = CardFooter;

export default ChitiCard;
