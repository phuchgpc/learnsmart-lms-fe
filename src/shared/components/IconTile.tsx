import {Center} from '@astryxdesign/core/Center';
import type {LucideIcon} from 'lucide-react';
import {cn} from '@/lib/cn';
import {AppIcon} from './AppIcon';

const SIZES = {
  md: {tile: 'size-8 rounded-md', icon: 'sm'},
  lg: {tile: 'size-14 rounded-lg', icon: 'lg'},
} as const;

const TONES = {
  brand: 'bg-brand text-brand-ink',
  dark: 'bg-black text-white',
} as const;

export interface IconTileProps {
  icon: LucideIcon;
  size?: keyof typeof SIZES;
  /** `brand` (default): brand-colored tile, glyph in the better of black or white. `dark`: black tile, white glyph. */
  tone?: keyof typeof TONES;
}

/**
 * Tile with a glyph: brand color with black on LS-orange (8.1:1), or black with white. Decorative: always next
 * to text that says the same thing (brand name, a result heading).
 */
export function IconTile({icon, size = 'md', tone = 'brand'}: IconTileProps) {
  const style = SIZES[size];
  return (
    <Center className={cn('shrink-0', TONES[tone], style.tile)}>
      <AppIcon icon={icon} size={style.icon} />
    </Center>
  );
}
