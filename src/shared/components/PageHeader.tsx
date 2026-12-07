import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';

export interface PageHeaderProps {
  /** The page's h1: read by screen readers, not shown (pages show their own visible heading). */
  title: string;
  /** Breadcrumbs or back link above the actions. */
  eyebrow?: ReactNode;
  /** Page-level actions, aligned to the end. */
  actions?: ReactNode;
}

/**
 * The page's h1 block. AppShell renders no heading, so every page starts with this. The h1 is
 * screen-reader only; being out of the layout flow, it takes no space when there is nothing else.
 */
export function PageHeader({title, eyebrow, actions}: PageHeaderProps) {
  const heading = (
    <Heading level={1} className="sr-only">
      {title}
    </Heading>
  );
  if (!eyebrow && !actions) return heading;
  return (
    <VStack gap={2}>
      {heading}
      {eyebrow}
      {actions && (
        <HStack gap={2} hAlign="end" wrap="wrap">
          {actions}
        </HStack>
      )}
    </VStack>
  );
}
