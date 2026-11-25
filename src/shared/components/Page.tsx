import type {ReactNode} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {PageHeader, type PageHeaderProps} from './PageHeader';

export interface PageProps extends PageHeaderProps {
  children?: ReactNode;
  /** Readable max width for forms and text-heavy pages; tables/dashboards use full width. */
  width?: 'full' | 'readable';
}

const MAX_WIDTH = {full: '100%', readable: 880} as const;

/** Standard page frame: header + content with the app's spacing rhythm. */
export function Page({children, width = 'full', ...header}: PageProps) {
  return (
    <VStack gap={6} padding={6} maxWidth={MAX_WIDTH[width]} width="100%">
      <PageHeader {...header} />
      {children}
    </VStack>
  );
}
