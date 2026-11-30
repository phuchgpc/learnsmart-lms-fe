import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {CatalogResource, ResourceListParams, UploadKind, VideoPreview} from '../model/types';

/** Resource library: every finished video and SCORM package (proposed catalog API §6). */
export const resourcesApi = {
  /** Newest first. Uploads still `uploading` are not listed. */
  list({search, kind, status, usage, ...page}: ResourceListParams = {}) {
    return apiRequest<Paginated<CatalogResource>>(endpoints.catalogResources, {
      query: {search, kind, status, usage, ...toPageQuery(page)},
    });
  },

  /** Uploader or master admin; 409 `resource_in_use` while a lesson uses it. */
  remove({kind, id}: {kind: UploadKind; id: string}) {
    return apiRequest<void>(kind === 'video' ? endpoints.video(id) : endpoints.scormPackage(id), {
      method: 'DELETE',
    });
  },

  /** Signed stream of a `ready` video (409 `video_not_ready` otherwise). */
  videoPreview(videoId: string) {
    return apiRequest<VideoPreview>(endpoints.videoPreview(videoId));
  },
};
