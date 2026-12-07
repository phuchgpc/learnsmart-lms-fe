import {ProgressBar} from '@astryxdesign/core/ProgressBar';

export interface ProgressMeterProps {
  /** Accessible name, e.g. "Tiến độ khoá học …". */
  label: string;
  value: number;
  /** Defaults to 100 (a percentage). */
  max?: number;
  /** Text beside the bar; a percentage by default. */
  formatValue?: (value: number, max: number) => string;
}

/** Progress bar in the brand color, with its value. */
export function ProgressMeter({label, value, max = 100, formatValue}: ProgressMeterProps) {
  return (
    <ProgressBar
      label={label}
      isLabelHidden
      hasValueLabel
      value={value}
      max={max}
      formatValueLabel={formatValue}
    />
  );
}
