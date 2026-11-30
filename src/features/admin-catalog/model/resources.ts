import type {CatalogResource, ResourceState, ResourceStatus} from './types';

/** The library filter a state belongs to (same grouping as the API's `status`). */
export function resourceStatusOf(state: ResourceState): ResourceStatus {
  switch (state) {
    case 'ready':
      return 'ready';
    case 'processing':
    case 'validating':
      return 'processing';
    case 'failed':
    case 'invalid':
      return 'error';
  }
}

/** Still being encoded / validated: the library polls while one is on screen. */
export const hasPendingResources = (resources: readonly CatalogResource[]) =>
  resources.some(resource => resourceStatusOf(resource.state) === 'processing');

/** Why the resource cannot be deleted by this user right now, or null. */
export function deleteBlock(resource: CatalogResource): 'not_allowed' | 'in_use' | null {
  if (!resource.can_delete) return 'not_allowed';
  return resource.usages.length > 0 ? 'in_use' : null;
}
