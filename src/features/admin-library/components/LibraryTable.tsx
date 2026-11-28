import type {ReactNode} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {Download, Trash2} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDate} from '@/lib/format/date';
import {formatBytes} from '@/lib/format/number';
import {AppIcon} from '@/shared/components';
import {fileIconFor} from '../config/fileTypes';
import type {LibraryFile} from '../model/types';

export interface LibraryTableProps {
  files: LibraryFile[];
  onDownload: (file: LibraryFile) => Promise<unknown>;
  onDelete: (file: LibraryFile) => void;
  emptyState: ReactNode;
}

const copy = content.admin.library;

export function LibraryTable({files, onDownload, onDelete, emptyState}: LibraryTableProps) {
  const columns: TableColumn<LibraryFile>[] = [
    {
      key: 'file',
      header: copy.columns.file,
      width: proportional(3, {minWidth: 260}),
      renderCell: file => (
        <HStack gap={3} vAlign="center">
          <Center className="size-10 shrink-0 rounded-md bg-muted text-primary">
            <AppIcon icon={fileIconFor(file.content_type)} size="sm" />
          </Center>
          <VStack gap={0.5}>
            <Text weight="medium" maxLines={1}>
              {file.original_name}
            </Text>
            <Text type="supporting" color="secondary">
              {formatBytes(file.size_bytes)}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: 'uploaded_by',
      header: copy.columns.uploadedBy,
      width: proportional(1, {minWidth: 160}),
      renderCell: file => <Text>{file.uploaded_by.full_name}</Text>,
    },
    {
      key: 'created_at',
      header: copy.columns.createdAt,
      width: proportional(1, {minWidth: 120}),
      renderCell: file => <Text>{formatDate(file.created_at)}</Text>,
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(104),
      align: 'end',
      renderCell: file => (
        <HStack gap={1} hAlign="end">
          <IconButton
            variant="ghost"
            label={copy.download(file.original_name)}
            icon={<AppIcon icon={Download} />}
            clickAction={() => onDownload(file).then(() => undefined)}
          />
          {file.can_delete && (
            <IconButton
              variant="ghost"
              label={copy.remove(file.original_name)}
              icon={<AppIcon icon={Trash2} />}
              onClick={() => onDelete(file)}
            />
          )}
        </HStack>
      ),
    },
  ];

  return <Table data={files} columns={columns} idKey="id" hasHover emptyState={emptyState} />;
}
