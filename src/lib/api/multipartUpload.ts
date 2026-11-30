import {NetworkError} from './errors';
import {putToSignedUrl, UploadHttpError} from './upload';

/** A presigned multipart upload (SAD 5.4): one URL per part, all of `part_size` but the last. */
export interface MultipartTicket {
  part_size: number;
  parts: {part_number: number; url: string}[];
}

export interface UploadedPart {
  part_number: number;
  etag: string;
}

export interface MultipartOptions {
  /** 0–1 over the whole file. */
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
  /** Extra tries per part after a network error or a 5xx. */
  retries?: number;
}

/** Storage answered without an `ETag` header the browser may read (CORS ExposeHeaders). */
export class MissingEtagError extends Error {
  constructor() {
    super('Upload part has no readable ETag header');
    this.name = 'MissingEtagError';
  }
}

const isRetryable = (error: unknown) =>
  error instanceof NetworkError || (error instanceof UploadHttpError && error.status >= 500);

/**
 * PUT each part straight to storage, in order, retrying a failed part a few times instead of
 * restarting the whole file. Returns the parts with their ETags for the "complete" call.
 */
export async function uploadParts(
  ticket: MultipartTicket,
  file: Blob,
  {onProgress, signal, retries = 2}: MultipartOptions = {},
): Promise<UploadedPart[]> {
  const uploaded: UploadedPart[] = [];
  let sentBytes = 0;
  const total = file.size || 1;

  for (const part of [...ticket.parts].sort((a, b) => a.part_number - b.part_number)) {
    const start = (part.part_number - 1) * ticket.part_size;
    const chunk = file.slice(start, Math.min(start + ticket.part_size, file.size));
    let etag: string | null = null;
    for (let attempt = 0; ; attempt++) {
      try {
        etag = await putToSignedUrl(
          {upload_url: part.url, method: 'PUT', headers: {}},
          chunk,
          fraction => onProgress?.((sentBytes + fraction * chunk.size) / total),
          signal,
        );
        break;
      } catch (error) {
        if (signal?.aborted || attempt >= retries || !isRetryable(error)) throw error;
      }
    }
    if (!etag) throw new MissingEtagError();
    sentBytes += chunk.size;
    uploaded.push({part_number: part.part_number, etag});
  }
  onProgress?.(1);
  return uploaded;
}
