import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';

export interface PageHeaderProps {
  title: string;
  description?: string;
  /** Breadcrumbs or back link above the title. */
  eyebrow?: ReactNode;
  /** Page-level actions, aligned to the end. */
  actions?: ReactNode;
}

/** The page's h1 block. AppShell renders no heading, so every page starts with this. */
export function PageHeader({title, description, eyebrow, actions}: PageHeaderProps) {
  return (
    <VStack gap={2}>
      {eyebrow}
      <HStack gap={4} hAlign="between" vAlign="start" wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>{title}</Heading>
          {description && <Text color="secondary">{description}</Text>}
        </VStack>
        {actions && <HStack gap={2}>{actions}</HStack>}
      </HStack>
    </VStack>
  );
}
