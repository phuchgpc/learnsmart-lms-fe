import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';

export interface CoverHeroProps {
  /** Background image; a solid black hero without it. */
  coverUrl?: string | null;
  eyebrow?: string;
  /** The page's h1. */
  title: string;
  description?: string;
  /** Stats, progress, actions — white text on the dark overlay. */
  children?: ReactNode;
}

/** Bold page hero: cover image under a black gradient, white text bottom-left. */
export function CoverHero({coverUrl, eyebrow, title, description, children}: CoverHeroProps) {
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
        className="relative flex flex-col justify-end gap-3 bg-linear-to-t from-black/90 via-black/55 to-black/10 p-6 lg:p-8"
      >
        {eyebrow && (
          <Text type="label" color="inherit" weight="semibold" className="text-white/80">
            {eyebrow}
          </Text>
        )}
        <Heading level={1} type="display-1" weight="bold" color="inherit" textWrap="balance">
          {title}
        </Heading>
        {description && (
          <Text type="large" color="inherit" className="max-w-2xl text-white/85" textWrap="pretty">
            {description}
          </Text>
        )}
        {children}
      </StackItem>
    </VStack>
  );
}
