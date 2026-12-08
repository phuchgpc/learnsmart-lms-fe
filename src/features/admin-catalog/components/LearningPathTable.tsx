import type {ReactNode} from 'react';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {StackItem} from '@astryxdesign/core/Stack';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {PencilLine, Route, Trash2} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDate} from '@/lib/format/date';
import {AppIcon, CoverImage} from '@/shared/components';
import type {CatalogLearningPath} from '../model/types';

export interface LearningPathTableProps {
  paths: CatalogLearningPath[];
  pathHref: (pathId: string) => string;
  /** Without it paths cannot be deleted here. */
  onRemove?: (path: CatalogLearningPath) => void;
  emptyState: ReactNode;
}

const copy = content.catalog;

/** Learning paths with the courses they line up. */
export function LearningPathTable({paths, pathHref, onRemove, emptyState}: LearningPathTableProps) {
  const columns: TableColumn<CatalogLearningPath>[] = [
    {
      key: 'path',
      header: copy.paths.columns.path,
      width: proportional(3, {minWidth: 300}),
      renderCell: path => (
        <HStack gap={3} vAlign="center">
          <StackItem className="w-20 shrink-0">
            <CoverImage src={path.cover_url} fallbackIcon={Route} />
          </StackItem>
          <VStack gap={0.5}>
            <Link href={pathHref(path.id)} weight="medium" color="primary" hasUnderline>
              {path.title}
            </Link>
            <Text type="supporting" color="secondary" maxLines={1}>
              {path.description}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: 'courses',
      header: copy.paths.columns.courses,
      width: proportional(3, {minWidth: 260}),
      renderCell: path =>
        path.courses.length ? (
          <VStack gap={0.5}>
            <Text>{copy.counts.courses(path.courses.length)}</Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {path.courses.map(course => course.title).join(' → ')}
            </Text>
          </VStack>
        ) : (
          <Text color="secondary">{copy.paths.noCourses}</Text>
        ),
    },
    {
      key: 'updated_at',
      header: copy.paths.columns.updatedAt,
      width: proportional(1, {minWidth: 120}),
      renderCell: path => <Text>{formatDate(path.updated_at ?? path.created_at ?? '')}</Text>,
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.paths.columns.actions}</VisuallyHidden>,
      width: pixel(64),
      align: 'end',
      renderCell: path => (
        <MoreMenu
          label={copy.paths.rowActions(path.title)}
          alignment="end"
          items={[
            {
              id: 'edit',
              label: copy.paths.actions.edit,
              icon: <AppIcon icon={PencilLine} />,
              href: pathHref(path.id),
            },
            ...(onRemove
              ? [
                  {
                    id: 'remove',
                    label: copy.paths.actions.remove,
                    icon: <AppIcon icon={Trash2} />,
                    variant: 'destructive' as const,
                    onClick: () => onRemove(path),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <Table
      data={paths}
      columns={columns}
      idKey="id"
      hasHover
      rowCount={paths.length}
      emptyState={emptyState}
    />
  );
}
