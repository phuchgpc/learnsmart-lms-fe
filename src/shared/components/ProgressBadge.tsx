import {Badge} from '@astryxdesign/core/Badge';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {formatPercent} from '@/lib/format/number';
import {ProgressRing, type ProgressRingProps} from './ProgressRing';

export interface ProgressBadgeProps {
  /** 0–100. */
  value: number;
  /** Read before the percentage by screen readers, e.g. "Tiến độ". */
  label: string;
  size?: ProgressRingProps['size'];
}

/** Compact progress for cards: a ring and the percentage, in a badge. */
export function ProgressBadge({value, label, size}: ProgressBadgeProps) {
  return (
    <Badge
      variant="brand-soft"
      icon={<ProgressRing value={value} size={size} />}
      label={
        <>
          <VisuallyHidden>{`${label} `}</VisuallyHidden>
          {formatPercent(value)}
        </>
      }
    />
  );
}
