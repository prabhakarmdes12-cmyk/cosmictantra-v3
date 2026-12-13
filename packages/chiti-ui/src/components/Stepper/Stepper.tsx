import React, { forwardRef } from 'react';
import styles from './Stepper.module.css';

export type StepStatus = 'completed' | 'current' | 'pending' | 'error';
export type StepperOrientation = 'horizontal' | 'vertical';

export interface StepItem {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export interface StepperProps {
  steps: StepItem[];
  currentStep: number; // 0-indexed
  orientation?: StepperOrientation;
  onStepClick?: (index: number) => void;
  className?: string;
}

export const ChitiStepper = forwardRef<HTMLDivElement, StepperProps>(({
  steps = [],
  currentStep = 0,
  orientation = 'horizontal',
  onStepClick,
  className = '',
}, ref) => {
  const orientationClass = styles[`orientation_${orientation}`];

  return (
    <div
      ref={ref}
      role="list"
      aria-label="Progress Stepper"
      className={`${styles.stepper} ${orientationClass} ${className}`.trim()}
    >
      {steps.map((step, index) => {
        let status: StepStatus = 'pending';
        if (index < currentStep) status = 'completed';
        else if (index === currentStep) status = 'current';

        const isLast = index === steps.length - 1;
        const isCompleted = index < currentStep;
        const statusClass = styles[`status_${status}`];

        return (
          <div
            key={index}
            role="listitem"
            aria-current={!onStepClick && status === 'current' ? 'step' : undefined}
            className={`${styles.step} ${statusClass}`}
          >
            {/* Connector Line */}
            {!isLast && (
              <div
                className={`${styles.line} ${isCompleted ? styles.line_completed : ''}`}
                aria-hidden="true"
              />
            )}

            {onStepClick ? (
              <button
                type="button"
                aria-current={status === 'current' ? 'step' : undefined}
                onClick={() => onStepClick(index)}
                style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'inherit', alignItems: 'inherit', gap: 'inherit', textAlign: 'inherit' }}
              >
                <div className={styles.bubble} aria-hidden="true">
                  {status === 'completed' ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : step.icon ? (
                    step.icon
                  ) : (
                    index + 1
                  )}
                </div>
                <div className={styles.content}>
                  <span className={styles.title}>{step.title}</span>
                  {step.description && (
                    <span className={styles.description}>{step.description}</span>
                  )}
                </div>
              </button>
            ) : (
              <>
                <div className={styles.bubble} aria-hidden="true">
                  {status === 'completed' ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : step.icon ? (
                    step.icon
                  ) : (
                    index + 1
                  )}
                </div>
                <div className={styles.content}>
                  <span className={styles.title}>{step.title}</span>
                  {step.description && (
                    <span className={styles.description}>{step.description}</span>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
});

ChitiStepper.displayName = 'ChitiStepper';

export default ChitiStepper;
