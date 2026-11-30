import type {ReactNode} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {formatDate} from '@/lib/format/date';
import {AppIcon} from '@/shared/components';
import {
  RESOURCE_ACTIONS,
  RESOURCE_KIND_STYLES,
  availableResourceActions,
  resourceActionBlock,
  resourceSummary,
  type ResourceAction,
} from '../config/resources';
import type {CatalogResource} from '../model/types';
import {ResourceStateBadge} from './ResourceStateBadge';

export interface ResourceTableProps {
  resources: CatalogResource[];
  onOpen: (resource: CatalogResource) => void;
  onRetry: (resource: CatalogResource) => void;
  onRemove: (resource: CatalogResource) => void;
  emptyState: ReactNode;
}

const copy = content.catalog.resources;

/** Every finished upload: what it is, whether it is ready, where it is used, who added it. */
export function ResourceTable({
  resources,
  onOpen,
  onRetry,
  onRemove,
  emptyState,
}: ResourceTableProps) {
  const handlers: Record<ResourceAction, (resource: CatalogResource) => void> = {
    details: onOpen,
    retry: onRetry,
    remove: onRemove,
  };
  const menuItems = (resource: CatalogResource) =>
    availableResourceActions(resource).map(action => {
      const {label, icon, isDestructive} = RESOURCE_ACTIONS[action];
      const block = resourceActionBlock(action, resource);
      return {
        id: action,
        label,
        icon: <AppIcon icon={icon} />,
        variant: isDestructive ? ('destructive' as const) : undefined,
        isDisabled: block !== null,
        description: block ?? undefined,
        onClick: () => handlers[action](resource),
      };
    });

  const columns: TableColumn<CatalogResource>[] = [
    {
      key: 'file',
      header: copy.columns.file,
      width: proportional(3, {minWidth: 300}),
      renderCell: resource => (
        <HStack gap={3} vAlign="center">
          <Center className="size-10 shrink-0 rounded-md bg-muted text-primary">
            <AppIcon icon={RESOURCE_KIND_STYLES[resource.kind].icon} size="sm" />
          </Center>
          <VStack gap={0.5}>
            <Link onClick={() => onOpen(resource)} weight="medium" color="primary" hasUnderline>
              {resource.original_name}
            </Link>
            <Text type="supporting" color="secondary">
              {resourceSummary(resource)}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: 'state',
      header: copy.columns.status,
      width: proportional(1, {minWidth: 170}),
      renderCell: resource => <ResourceStateBadge state={resource.state} />,
    },
    {
      key: 'usages',
      header: copy.columns.usage,
      width: proportional(1, {minWidth: 120}),
      renderCell: resource => (
        <Text color={resource.usages.length ? 'primary' : 'secondary'}>
          {copy.usageCount(resource.usages.length)}
        </Text>
      ),
    },
    {
      key: 'uploaded_by',
      header: copy.columns.uploadedBy,
      width: proportional(1, {minWidth: 160}),
      renderCell: resource => <Text>{resource.uploaded_by.full_name}</Text>,
    },
    {
      key: 'created_at',
      header: copy.columns.createdAt,
      width: proportional(1, {minWidth: 120}),
      renderCell: resource => <Text>{formatDate(resource.created_at)}</Text>,
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(64),
      align: 'end',
      renderCell: resource => (
        <MoreMenu
          label={copy.rowActions(resource.original_name)}
          alignment="end"
          items={menuItems(resource)}
        />
      ),
    },
  ];

  return (
    <Table
      data={resources}
      columns={columns}
      idKey="id"
      hasHover
      rowCount={resources.length}
      emptyState={emptyState}
    />
  );
}
