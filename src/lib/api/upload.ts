import {NetworkError} from './errors';

/** Storage answered with an HTTP error (5xx may be retried). */
export class UploadHttpError extends Error {
  constructor(readonly status: number) {
    super(`Upload failed with HTTP ${status}`);
    this.name = 'UploadHttpError';
  }
}

export interface SignedUpload {
  upload_url: string;
  method: 'PUT';
  headers: Record<string, string>;
}

/**
 * PUT a file straight to object storage (R2) with a presigned URL (integration doc §8.5).
 * Sends exactly the headers the backend returned — never `Authorization`.
 * XHR instead of fetch so callers get upload progress (0–1). Resolves with the `ETag` of the
 * response (multipart parts need it; R2's CORS rule must expose it), or null.
 */
export function putToSignedUrl(
  {upload_url, method, headers}: SignedUpload,
  file: Blob,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, upload_url);
    Object.entries(headers).forEach(([name, value]) => xhr.setRequestHeader(name, value));

    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve(xhr.getResponseHeader('ETag'))
        : reject(new UploadHttpError(xhr.status));
    xhr.onerror = () => reject(new NetworkError(new Error('Upload network error')));
    xhr.onabort = () => reject(new DOMException('Upload aborted', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), {once: true});

    xhr.send(file);
  });
}
