import { default as React } from 'react';
export type StepStatus = 'completed' | 'current' | 'pending' | 'error';
export type StepperOrientation = 'horizontal' | 'vertical';
export interface StepItem {
    title: string;
    description?: string;
    icon?: React.ReactNode;
}
export interface StepperProps {
    steps: StepItem[];
    currentStep: number;
    orientation?: StepperOrientation;
    onStepClick?: (index: number) => void;
    className?: string;
}
export declare const ChitiStepper: React.ForwardRefExoticComponent<StepperProps & React.RefAttributes<HTMLDivElement>>;
export default ChitiStepper;
