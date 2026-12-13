'use client';

import React, { useId, ReactNode } from 'react';
import styles from './RadioGroup.module.css';

export interface ChitiRadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface ChitiRadioGroupProps {
  name?: string;
  label?: ReactNode;
  options: ChitiRadioOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  orientation?: 'vertical' | 'horizontal';
  errorMessage?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export const ChitiRadioGroup: React.FC<ChitiRadioGroupProps> = ({
  name,
  label,
  options,
  value,
  defaultValue,
  onChange,
  orientation = 'vertical',
  errorMessage,
  required,
  disabled,
  className = '',
}) => {
  const generatedId = useId();
  const groupName = name || `chiti-radio-${generatedId}`;
  const errId = `${groupName}-err`;

  return (
    <fieldset
      className={`${styles.group} ${className}`.trim()}
      aria-invalid={errorMessage ? 'true' : undefined}
      aria-describedby={errorMessage ? errId : undefined}
      disabled={disabled}
    >
      {label && (
        <legend className={styles.legend}>
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </legend>
      )}
      <div
        role="radiogroup"
        aria-orientation={orientation}
        className={`${styles.options} ${orientation === 'horizontal' ? styles.options_horizontal : ''}`.trim()}
      >
        {options.map((option) => {
          const isSelected = value !== undefined ? value === option.value : undefined;
          const isDisabled = Boolean(disabled || option.disabled);
          const optionId = `${groupName}-${option.value}`;
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={`${styles.option} ${isSelected ? styles.option_selected : ''} ${isDisabled ? styles.option_disabled : ''}`.trim()}
            >
              <input
                id={optionId}
                type="radio"
                name={groupName}
                value={option.value}
                checked={isSelected}
                defaultChecked={value === undefined ? defaultValue === option.value : undefined}
                disabled={isDisabled}
                required={required}
                onChange={() => onChange?.(option.value)}
                className={styles.input}
              />
              <span className={styles.textGroup}>
                <span className={styles.optionLabel}>{option.label}</span>
                {option.description && <span className={styles.optionDesc}>{option.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {errorMessage && (
        <div id={errId} role="alert" className={styles.errorMessage}>
          {errorMessage}
        </div>
      )}
    </fieldset>
  );
};

export default ChitiRadioGroup;
