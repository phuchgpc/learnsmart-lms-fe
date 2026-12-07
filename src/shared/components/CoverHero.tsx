import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {cn} from '@/lib/cn';

export interface CoverHeroProps {
  /** Background image; a solid black hero without it. */
  coverUrl?: string | null;
  eyebrow?: string;
  /** A short line above the title that names the kind of page ("Learning Path"). */
  overline?: string;
  /** The page's h1 (or h2 inside an area that has its own h1). */
  title: string;
  headingLevel?: 1 | 2;
  description?: string;
  /** Stats, progress, actions — white text on the dark overlay. */
  children?: ReactNode;
  /** Text centered both ways in the hero (default: bottom-left). */
  isCentered?: boolean;
}

/** Bold page hero: cover image under a black gradient, white text bottom-left (or centered). */
export function CoverHero({
  coverUrl,
  eyebrow,
  overline,
  title,
  headingLevel = 1,
  description,
  children,
  isCentered = false,
}: CoverHeroProps) {
  return (
    <VStack
      as="section"
      className="relative min-h-56 overflow-hidden rounded-xl bg-black text-white lg:min-h-64"
    >
      {coverUrl && (
        <img src={coverUrl} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      <StackItem
        size="fill"
        className={cn(
          'relative flex flex-col gap-3 bg-linear-to-t from-black/90 via-black/55 to-black/10 p-6 lg:p-8',
          isCentered ? 'items-center justify-center text-center' : 'justify-end',
        )}
      >
        {overline && (
          <Text
            type="label"
            color="inherit"
            weight="bold"
            className="tracking-widest text-white/85 uppercase"
          >
            {overline}
          </Text>
        )}
        <Heading
          level={headingLevel}
          type="display-1"
          weight="bold"
          color="inherit"
          justify={isCentered ? 'center' : undefined}
          textWrap="balance"
        >
          {title}
        </Heading>
        {eyebrow && (
          <Text
            type="label"
            color="inherit"
            weight="semibold"
            className="absolute bottom-6 text-white/80"
          >
            {eyebrow}
          </Text>
        )}
        {description && (
          <Text
            type="large"
            color="inherit"
            weight="normal"
            className="max-w-2xl text-white/85"
            textWrap="pretty"
          >
            {description}
          </Text>
        )}
        {children}
      </StackItem>
    </VStack>
  );
}
