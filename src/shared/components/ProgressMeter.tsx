import {ProgressBar} from '@astryxdesign/core/ProgressBar';

export interface ProgressMeterProps {
  /** Accessible name, e.g. "Tiến độ khoá học …". */
  label: string;
  /** 0–100. */
  value: number;
}

/** Orange progress bar with its percentage. */
export function ProgressMeter({label, value}: ProgressMeterProps) {
  return <ProgressBar label={label} isLabelHidden hasValueLabel value={value} max={100} />;
}
