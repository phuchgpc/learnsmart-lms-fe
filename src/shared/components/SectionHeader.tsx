import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';

/** Section titles stand out: one step above the theme's heading size (h2 20px → 24px, h3 17px → 20px). */
const TITLE_SIZES = {2: 'text-2xl', 3: 'text-xl'} as const;

export interface SectionHeaderProps {
  title: string;
  id?: string;
  description?: string;
  /** A small line above the title that names the kind of section ("Learning Path"). */
  overline?: string;
  /** Short status line (e.g. "1/3 khoá hoàn thành"). */
  meta?: ReactNode;
  /** Small element on the title's line, after it (e.g. a progress badge). */
  titleAddon?: ReactNode;
  action?: ReactNode;
  level?: 2 | 3;
}

/** Heading row of a page section: title, optional line of context, one action. */
export function SectionHeader({
  title,
  id,
  overline,
  description,
  meta,
  titleAddon,
  action,
  level = 2,
}: SectionHeaderProps) {
  const heading = (
    <Heading level={level} id={id} weight="bold" className={TITLE_SIZES[level]}>
      {title}
    </Heading>
  );
  return (
    <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap" className="max-w-full">
      <VStack gap={1}>
        {overline && (
          <Text color="secondary" className="opacity-90">
            {overline}
          </Text>
        )}
        {titleAddon ? (
          <HStack gap={3} vAlign="center" wrap="wrap">
            {heading}
            {titleAddon}
          </HStack>
        ) : (
          heading
        )}
        {description && <Text color="secondary">{description}</Text>}
        {meta && (
          <Text type="supporting" color="secondary">
            {meta}
          </Text>
        )}
      </VStack>
      {action}
    </HStack>
  );
}
