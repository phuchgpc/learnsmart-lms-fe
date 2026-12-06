import {cn} from '@/lib/cn';

const SIZES = {
  sm: 'size-5 rounded-sm',
  md: 'size-9 rounded-md',
  lg: 'size-12 rounded-lg',
} as const;

export interface ColorSwatchProps {
  /** `#rrggbb`; null draws an empty (dashed) box — "no color". */
  color: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}

/**
 * A box filled with one color. The color is an SVG `fill`, so a value picked at runtime needs
 * no inline style. Decorative: the color's name or hex is always written next to it.
 */
export function ColorSwatch({color, size = 'md', className}: ColorSwatchProps) {
  return (
    <svg
      viewBox="0 0 1 1"
      aria-hidden
      focusable={false}
      className={cn(
        'shrink-0 ring-1 ring-black/15 ring-inset',
        color === null && 'border border-dashed border-border-strong ring-0',
        SIZES[size],
        className,
      )}
    >
      {color !== null && <rect width="1" height="1" fill={color} />}
    </svg>
  );
}
