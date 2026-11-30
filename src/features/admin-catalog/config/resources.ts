import type {BadgeProps} from '@astryxdesign/core/Badge';
import {
  CircleCheck,
  CircleX,
  Info,
  LoaderCircle,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import {content} from '@/content/vi';
import {LESSON_KINDS} from '@/features/learner/config/lessonKinds';
import {formatBytes, formatDuration} from '@/lib/format/number';
import {deleteBlock} from '../model/resources';
import {
  RESOURCE_STATUSES,
  RESOURCE_USAGES,
  UPLOAD_KINDS,
  type CatalogResource,
  type ResourceState,
  type UploadKind,
} from '../model/types';
import {ALL} from './courseStatus';

const copy = content.catalog.resources;

/** Resource state → badge (icon + text, never color alone). Pending work is info. */
export const RESOURCE_STATE_STYLES: Record<
  ResourceState,
  {icon: LucideIcon; badge: BadgeProps['variant']; label: string}
> = {
  ready: {icon: CircleCheck, badge: 'success', label: copy.states.ready},
  processing: {icon: LoaderCircle, badge: 'info', label: copy.states.processing},
  validating: {icon: LoaderCircle, badge: 'info', label: copy.states.validating},
  failed: {icon: CircleX, badge: 'error', label: copy.states.failed},
  invalid: {icon: CircleX, badge: 'error', label: copy.states.invalid},
};

/** Same icons as the lessons that use them. */
export const RESOURCE_KIND_STYLES: Record<UploadKind, {icon: LucideIcon; label: string}> = {
  video: {icon: LESSON_KINDS.video.icon, label: copy.kinds.video},
  scorm: {icon: LESSON_KINDS.scorm.icon, label: copy.kinds.scorm},
};

export const RESOURCE_KIND_FILTER_OPTIONS = [
  {value: ALL, label: copy.allKinds},
  ...UPLOAD_KINDS.map(kind => ({value: kind, label: copy.kinds[kind]})),
];

export const RESOURCE_STATUS_FILTER_OPTIONS = [
  {value: ALL, label: copy.allStatuses},
  ...RESOURCE_STATUSES.map(status => ({value: status, label: copy.statuses[status]})),
];

export const RESOURCE_USAGE_FILTER_OPTIONS = [
  {value: ALL, label: copy.allUsages},
  ...RESOURCE_USAGES.map(usage => ({value: usage, label: copy.usages[usage]})),
];

/** "Video · 52 MB · 0:21" / "SCORM 2004 · 12 MB": kind, size and what is known once ready. */
export function resourceSummary(resource: CatalogResource): string {
  const size = formatBytes(resource.size_bytes);
  if (resource.kind === 'video') {
    return resource.duration_seconds
      ? content.catalog.meta(copy.kinds.video, size, formatDuration(resource.duration_seconds))
      : content.catalog.meta(copy.kinds.video, size);
  }
  return content.catalog.meta(
    resource.version ? copy.scormVersion(resource.version) : copy.kinds.scorm,
    size,
  );
}

/* Row actions ------------------------------------------------------------------ */

export type ResourceAction = 'details' | 'retry' | 'remove';

/** Actions on a resource as data. Any catalog manager may re-encode a failed video. */
export const RESOURCE_ACTIONS: Record<
  ResourceAction,
  {
    label: string;
    icon: LucideIcon;
    isDestructive?: boolean;
    isAvailable: (resource: CatalogResource) => boolean;
  }
> = {
  details: {label: copy.actions.details, icon: Info, isAvailable: () => true},
  retry: {
    label: copy.actions.retry,
    icon: RotateCcw,
    isAvailable: resource => resource.kind === 'video' && resource.state === 'failed',
  },
  remove: {label: copy.actions.remove, icon: Trash2, isDestructive: true, isAvailable: () => true},
};

const ACTION_ORDER: readonly ResourceAction[] = ['details', 'retry', 'remove'];

export const availableResourceActions = (resource: CatalogResource) =>
  ACTION_ORDER.filter(action => RESOURCE_ACTIONS[action].isAvailable(resource));

/** Why a listed action cannot run for this resource (shown under it, disabled), or null. */
export function resourceActionBlock(
  action: ResourceAction,
  resource: CatalogResource,
): string | null {
  if (action !== 'remove') return null;
  switch (deleteBlock(resource)) {
    case 'in_use':
      return copy.removeBlocked.in_use(resource.usages.length);
    case 'not_allowed':
      return copy.removeBlocked.not_allowed;
    default:
      return null;
  }
}
