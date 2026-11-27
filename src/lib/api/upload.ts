import {NetworkError} from './errors';

export interface SignedUpload {
  upload_url: string;
  method: 'PUT';
  headers: Record<string, string>;
}

/**
 * PUT a file straight to object storage (R2) with a presigned URL (integration doc §8.5).
 * Sends exactly the headers the backend returned — never `Authorization`.
 * XHR instead of fetch so callers get upload progress (0–1).
 */
export function putToSignedUrl(
  {upload_url, method, headers}: SignedUpload,
  file: Blob,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, upload_url);
    Object.entries(headers).forEach(([name, value]) => xhr.setRequestHeader(name, value));

    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed with HTTP ${xhr.status}`));
    xhr.onerror = () => reject(new NetworkError(new Error('Upload network error')));
    xhr.onabort = () => reject(new DOMException('Upload aborted', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), {once: true});

    xhr.send(file);
  });
}
