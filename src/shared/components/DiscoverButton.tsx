import {Center} from '@astryxdesign/core/Center';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {ArrowRight} from 'lucide-react';
import {Link} from 'react-router';
import {cn} from '@/lib/cn';
import {AppIcon} from './AppIcon';

export interface DiscoverButtonProps {
  href: string;
  label: string;
  className?: string;
}

/**
 * A pill link after Obsidian UI's "Discover Button": a pale glass pill with a dark round arrow
 * at its left end. On hover or keyboard focus the disc grows to fill the pill and turns the brand color,
 * the arrow glides right and the label turns white. For the one call to action on a dark, busy
 * surface.
 *
 * Tailwind v4 moves things with the individual `translate` / `scale` properties, which
 * `transition-transform` (here: `transform` only) does not animate — use `transition-all`.
 */
export function DiscoverButton({href, label, className}: DiscoverButtonProps) {
  return (
    <Link
      to={href}
      className={cn(
        'group/discover relative isolate inline-flex h-16 max-w-full items-center overflow-hidden rounded-full bg-white text-black backdrop-blur-md',
        className,
      )}
    >
      {/* The disc: a transparent border keeps it 2px inside the pill while its width grows. */}
      <VStack
        aria-hidden
        className="absolute inset-y-0 left-0 -z-10 w-16 rounded-full border-2 border-transparent bg-black bg-clip-padding transition-all duration-500 ease-in-out group-hover/discover:w-full group-hover/discover:bg-brand group-focus-visible/discover:w-full group-focus-visible/discover:bg-brand motion-reduce:transition-none"
      />
      <Center className="size-16 shrink-0 text-white transition-all duration-500 ease-in-out group-hover/discover:translate-x-2 group-hover/discover:text-on-brand group-focus-visible/discover:translate-x-2 group-focus-visible/discover:text-on-brand motion-reduce:transition-none">
        <AppIcon icon={ArrowRight} size="lg" />
      </Center>
      <Text
        color="inherit"
        weight="bold"
        size="lg"
        className="pr-7 pl-4 whitespace-nowrap transition-colors duration-300 ease-in-out group-hover/discover:text-on-brand group-focus-visible/discover:text-on-brand motion-reduce:transition-none"
      >
        {label}
      </Text>
    </Link>
  );
}
