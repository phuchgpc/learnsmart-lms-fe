import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';

export interface SectionHeaderProps {
  title: string;
  id?: string;
  description?: string;
  /** Short status line (e.g. "1/3 khoá hoàn thành"). */
  meta?: ReactNode;
  action?: ReactNode;
  level?: 2 | 3;
}

/** Heading row of a page section: title, optional line of context, one action. */
export function SectionHeader({
  title,
  id,
  description,
  meta,
  action,
  level = 2,
}: SectionHeaderProps) {
  return (
    <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
      <VStack gap={1}>
        <Heading level={level} id={id} weight="bold">
          {title}
        </Heading>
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
