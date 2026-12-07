import {cn} from '@/lib/cn';

/** Geometry per size, in the SVG's own units; the class sets the rendered size. */
const SIZES = {
  /** 12 px — inside a badge on a dense card. */
  sm: {box: 16, radius: 6, stroke: 2.5, className: 'size-3'},
  /** 16 px — inside a badge on a featured card. */
  md: {box: 20, radius: 8, stroke: 3, className: 'size-4'},
  /** 40 px — standing alone beside a percentage. */
  lg: {box: 40, radius: 17, stroke: 4.5, className: 'size-10'},
} as const;

export interface ProgressRingProps {
  /** 0–100. */
  value: number;
  size?: keyof typeof SIZES;
  className?: string;
  /** Overrides the gray track's stroke, e.g. to recolor the ring on a colored card. */
  trackClassName?: string;
  /** Overrides the brand-colored arc's stroke. */
  arcClassName?: string;
}

/**
 * Circular progress: an arc in the brand color (orange, or the group's) on a gray track, starting at 12 o'clock.
 * Decorative — always show the value as text beside it.
 */
export function ProgressRing({
  value,
  size = 'sm',
  className,
  trackClassName,
  arcClassName,
}: ProgressRingProps) {
  const {box, radius, stroke, className: sizeClass} = SIZES[size];
  const ratio = Math.min(100, Math.max(0, value)) / 100;
  const center = box / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg
      viewBox={`0 0 ${box} ${box}`}
      aria-hidden
      focusable={false}
      className={cn('shrink-0 -rotate-90', sizeClass, className)}
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        strokeWidth={stroke}
        className={cn('fill-none stroke-border-strong', trackClassName)}
      />
      {ratio > 0 && (
        <circle
          cx={center}
          cy={center}
          r={radius}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className={cn('fill-none stroke-brand', arcClassName)}
        />
      )}
    </svg>
  );
}
