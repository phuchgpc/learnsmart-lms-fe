import type {ReactNode} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import type {LucideIcon} from 'lucide-react';
import {AppIcon} from '../AppIcon';

export interface ListEmptyProps {
  icon: LucideIcon;
  /** Filters are active: say "no match" and offer to clear them. */
  isFiltered: boolean;
  empty: {title: string; description: string};
  noResults: {title: string; description: string; clear: string};
  onClear: () => void;
  /** Call to action when the list is truly empty (e.g. "Add learner"). */
  action?: ReactNode;
}

/** Empty table body: "nothing yet" vs "nothing matches your filters". */
export function ListEmpty({icon, isFiltered, empty, noResults, onClear, action}: ListEmptyProps) {
  const copy = isFiltered ? noResults : empty;
  return (
    <EmptyState
      isCompact
      headingLevel={3}
      icon={<AppIcon icon={icon} size="lg" />}
      title={copy.title}
      description={copy.description}
      actions={
        isFiltered ? (
          <Button variant="secondary" label={noResults.clear} onClick={onClear} />
        ) : (
          action
        )
      }
    />
  );
}
