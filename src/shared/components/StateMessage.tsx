import type {ReactNode} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import type {LucideIcon} from 'lucide-react';
import {AppIcon} from './AppIcon';

export interface StateMessageProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actions?: ReactNode;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  isCompact?: boolean;
}

/** Centered icon + message + actions: base of empty, error, forbidden and placeholder states. */
export function StateMessage({icon, headingLevel = 2, ...props}: StateMessageProps) {
  return (
    <Center padding={8}>
      <EmptyState icon={<AppIcon icon={icon} size="lg" />} headingLevel={headingLevel} {...props} />
    </Center>
  );
}
