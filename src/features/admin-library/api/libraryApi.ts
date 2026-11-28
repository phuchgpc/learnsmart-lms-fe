import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import {putToSignedUrl} from '@/lib/api/upload';
import type {DownloadLink, LibraryFile, LibraryListParams, UploadTicket} from '../model/types';

/** Integration doc §8.5. */
export const libraryApi = {
  list(groupId: string, {search, type, ...page}: LibraryListParams = {}) {
    return apiRequest<Paginated<LibraryFile>>(endpoints.library(groupId), {
      query: {search, type, ...toPageQuery(page)},
    });
  },

  /**
   * 3-step upload: get a signed URL → PUT the file to R2 (no Authorization header) →
   * confirm (the server checks the real size). 400 `file_type_not_allowed` |
   * `file_too_large` | `empty_file` | `upload_not_found`.
   */
  async upload(
    groupId: string,
    file: File,
    options: {
      /** Must match the extension; browsers may leave `file.type` empty. */
      contentType?: string;
      onProgress?: (fraction: number) => void;
      signal?: AbortSignal;
    } = {},
  ): Promise<LibraryFile> {
    const contentType = options.contentType ?? file.type;
    const ticket = await apiRequest<UploadTicket>(endpoints.libraryUploadUrl(groupId), {
      method: 'POST',
      body: {filename: file.name, content_type: contentType, size: file.size},
      signal: options.signal,
    });
    await putToSignedUrl(ticket, file, options.onProgress, options.signal);
    return apiRequest<LibraryFile>(endpoints.libraryConfirm(groupId, ticket.id), {
      method: 'POST',
      signal: options.signal,
    });
  },

  /** URL lives 5 minutes and forces download. */
  getDownloadLink(groupId: string, fileId: string) {
    return apiRequest<DownloadLink>(endpoints.libraryDownload(groupId, fileId));
  },

  /** Uploader or group admin; otherwise 403. */
  remove(groupId: string, fileId: string) {
    return apiRequest<void>(endpoints.libraryFile(groupId, fileId), {method: 'DELETE'});
  },
};
