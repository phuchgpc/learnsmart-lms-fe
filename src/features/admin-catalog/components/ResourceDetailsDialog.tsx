import {useId} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {List, ListItem} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {RotateCcw, Trash2} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDateTime} from '@/lib/format/date';
import {formatBytes, formatDuration} from '@/lib/format/number';
import {AppIcon} from '@/shared/components';
import {useVideoPreview} from '../api/queries';
import {RESOURCE_KIND_STYLES, resourceSummary} from '../config/resources';
import {deleteBlock} from '../model/resources';
import type {CatalogResource} from '../model/types';
import {CourseStatusBadge} from './CourseStatusBadge';
import {ResourceStateBadge} from './ResourceStateBadge';
import {VideoPreviewPlayer} from './VideoPreviewPlayer';

const copy = content.catalog.resources;

export interface ResourceDetailsDialogProps {
  /** The resource shown; null closes the dialog. */
  resource: CatalogResource | null;
  onClose: () => void;
  courseHref: (courseId: string) => string;
  onRetry: (resource: CatalogResource) => void;
  onRemove: (resource: CatalogResource) => void;
  isRetrying?: boolean;
}

/** One resource: watch it (ready video), its facts, and every lesson that shows it. */
export function ResourceDetailsDialog({
  resource,
  onClose,
  courseHref,
  onRetry,
  onRemove,
  isRetrying,
}: ResourceDetailsDialogProps) {
  const onOpenChange = (isOpen: boolean) => !isOpen && onClose();
  return (
    <Dialog isOpen={resource !== null} onOpenChange={onOpenChange} width={640} padding={0}>
      {resource && (
        <>
          <DialogHeader
            title={resource.original_name}
            subtitle={resourceSummary(resource)}
            onOpenChange={onOpenChange}
          />
          <ResourceDetails resource={resource} courseHref={courseHref} />
          <HStack gap={2} hAlign="end" padding={5} className="border-t border-border">
            {resource.kind === 'video' && resource.state === 'failed' && (
              <Button
                variant="secondary"
                label={copy.actions.retry}
                icon={<AppIcon icon={RotateCcw} />}
                isLoading={isRetrying}
                onClick={() => onRetry(resource)}
              />
            )}
            {deleteBlock(resource) === null && (
              <Button
                variant="destructive"
                label={copy.actions.remove}
                icon={<AppIcon icon={Trash2} />}
                onClick={() => onRemove(resource)}
              />
            )}
            <Button variant="primary" label={content.common.actions.close} onClick={onClose} />
          </HStack>
        </>
      )}
    </Dialog>
  );
}

function ResourceDetails({
  resource,
  courseHref,
}: {
  resource: CatalogResource;
  courseHref: (courseId: string) => string;
}) {
  const usagesId = useId();
  const isReadyVideo = resource.kind === 'video' && resource.state === 'ready';
  const preview = useVideoPreview(isReadyVideo ? resource.id : null);
  const detail = copy.detail;

  return (
    <VStack gap={5} padding={5}>
      {isReadyVideo && (
        <VideoPreviewPlayer
          preview={preview.data ?? null}
          hasError={preview.isError}
          onRetry={() => void preview.refetch()}
          label={detail.previewLabel(resource.original_name)}
        />
      )}
      {(resource.state === 'failed' || resource.state === 'invalid') && (
        <Banner
          status="error"
          title={detail.errorTitle[resource.state]}
          description={resource.error ?? undefined}
        />
      )}
      {(resource.state === 'processing' || resource.state === 'validating') && (
        <Banner status="info" title={detail.pending[resource.state]} />
      )}

      <MetadataList>
        <MetadataListItem label={detail.kind}>
          <Text>{RESOURCE_KIND_STYLES[resource.kind].label}</Text>
        </MetadataListItem>
        <MetadataListItem label={detail.status}>
          <ResourceStateBadge state={resource.state} />
        </MetadataListItem>
        <MetadataListItem label={detail.size}>
          <Text>{formatBytes(resource.size_bytes)}</Text>
        </MetadataListItem>
        {resource.duration_seconds !== null && (
          <MetadataListItem label={detail.duration}>
            <Text>{formatDuration(resource.duration_seconds)}</Text>
          </MetadataListItem>
        )}
        {resource.version && (
          <MetadataListItem label={detail.version}>
            <Text>{copy.scormVersion(resource.version)}</Text>
          </MetadataListItem>
        )}
        <MetadataListItem label={detail.uploadedBy}>
          <Text>{resource.uploaded_by.full_name}</Text>
        </MetadataListItem>
        <MetadataListItem label={detail.createdAt}>
          <Text>{formatDateTime(resource.created_at)}</Text>
        </MetadataListItem>
      </MetadataList>

      <VStack as="section" gap={2} aria-labelledby={usagesId}>
        <Heading level={3} weight="semibold" id={usagesId}>
          {detail.usagesTitle}
        </Heading>
        {resource.usages.length === 0 ? (
          <Text color="secondary">{detail.noUsages}</Text>
        ) : (
          <List hasDividers density="compact" edge="flush">
            {resource.usages.map(usage => (
              <ListItem
                key={usage.lesson.id}
                label={usage.lesson.title}
                description={
                  usage.can_manage
                    ? usage.course.title
                    : content.catalog.meta(usage.course.title, detail.notManaged)
                }
                href={usage.can_manage ? courseHref(usage.course.id) : undefined}
                endContent={<CourseStatusBadge status={usage.course.status} />}
              />
            ))}
          </List>
        )}
      </VStack>
    </VStack>
  );
}
