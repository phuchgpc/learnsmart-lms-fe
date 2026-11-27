import type {ReactNode} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {cn} from '@/lib/cn';
import {PageHeader, type PageHeaderProps} from './PageHeader';

const MAX_WIDTH = {full: '100%', wide: 1200, readable: 880} as const;

export interface PageFrameProps {
  children?: ReactNode;
  /** `wide` for learner pages, `readable` for forms and text, `full` for tables. */
  width?: keyof typeof MAX_WIDTH;
  gap?: 6 | 8 | 10;
}

/** Page container: spacing rhythm and a centered max width. */
export function PageFrame({children, width = 'full', gap = 6}: PageFrameProps) {
  return (
    <VStack
      gap={gap}
      width="100%"
      maxWidth={MAX_WIDTH[width]}
      className={cn('mx-auto px-4 py-6 sm:px-6 lg:py-8')}
    >
      {children}
    </VStack>
  );
}

export interface PageProps extends PageHeaderProps, Omit<PageFrameProps, 'children'> {
  children?: ReactNode;
}

/** Standard page: header (the page's h1) + content. */
export function Page({children, width, gap, ...header}: PageProps) {
  return (
    <PageFrame width={width} gap={gap}>
      <PageHeader {...header} />
      {children}
    </PageFrame>
  );
}
