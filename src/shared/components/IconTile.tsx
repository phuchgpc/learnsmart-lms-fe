import {Center} from '@astryxdesign/core/Center';
import type {LucideIcon} from 'lucide-react';
import {cn} from '@/lib/cn';
import {AppIcon} from './AppIcon';

const SIZES = {
  md: {tile: 'size-8 rounded-md', icon: 'sm'},
  lg: {tile: 'size-14 rounded-lg', icon: 'lg'},
} as const;

export interface IconTileProps {
  icon: LucideIcon;
  size?: keyof typeof SIZES;
}

/**
 * LS-orange tile with a black glyph (8.1:1). Decorative: always next to text that says
 * the same thing (brand name, a result heading).
 */
export function IconTile({icon, size = 'md'}: IconTileProps) {
  const style = SIZES[size];
  return (
    <Center className={cn('shrink-0 bg-ls-orange text-black', style.tile)}>
      <AppIcon icon={icon} size={style.icon} />
    </Center>
  );
}
