export interface DatePickerProps {
    value?: Date | string;
    defaultValue?: Date | string;
    onChange?: (date: Date) => void;
    placeholder?: string;
    label?: string;
    minDate?: Date;
    maxDate?: Date;
    disabled?: boolean;
    className?: string;
    id?: string;
}
export declare const ChitiDatePicker: import('react').ForwardRefExoticComponent<DatePickerProps & import('react').RefAttributes<HTMLButtonElement>>;
export default ChitiDatePicker;
