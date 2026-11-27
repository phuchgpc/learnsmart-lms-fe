import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Center} from '@astryxdesign/core/Center';
import {ImageOff, type LucideIcon} from 'lucide-react';
import {cn} from '@/lib/cn';
import {AppIcon} from './AppIcon';

export interface CoverImageProps {
  src: string | null | undefined;
  /** Empty when decorative (the title is next to it). */
  alt?: string;
  ratio?: number;
  /** Shown when there is no image. */
  fallbackIcon?: LucideIcon;
  /** Rounded corners; off when the image sits flush in a card. */
  isRounded?: boolean;
}

/** Image cropped to a ratio, with a brand-tinted placeholder when missing. */
export function CoverImage({
  src,
  alt = '',
  ratio = 16 / 9,
  fallbackIcon = ImageOff,
  isRounded = true,
}: CoverImageProps) {
  return (
    <AspectRatio ratio={ratio}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={cn('size-full object-cover', isRounded && 'rounded-lg')}
        />
      ) : (
        <Center
          className={cn(
            'size-full bg-ls-orange-subtle text-ls-orange-strong',
            isRounded && 'rounded-lg',
          )}
        >
          <AppIcon icon={fallbackIcon} size="lg" />
        </Center>
      )}
    </AspectRatio>
  );
}
