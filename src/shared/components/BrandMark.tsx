import {Center} from '@astryxdesign/core/Center';
import {GraduationCap} from 'lucide-react';
import {AppIcon} from './AppIcon';

/**
 * Placeholder brand mark (LS-orange tile, black glyph — 8.1:1 contrast).
 * Decorative: always rendered next to the app name. Swap for the real logo when available.
 */
export function BrandMark() {
  return (
    <Center className="size-8 shrink-0 rounded-md bg-ls-orange text-black">
      <AppIcon icon={GraduationCap} size="sm" />
    </Center>
  );
}
