/** Group library (integration doc §8.5). Every active member can list, upload and download. */
export type LibraryFileType = 'pdf' | 'word' | 'excel' | 'powerpoint' | 'image';

export interface LibraryFile {
  id: string;
  original_name: string;
  content_type: string;
  size_bytes: number;
  uploaded_by: {id: string; full_name: string};
  /** Uploader or group admin. */
  can_delete: boolean;
  created_at: string;
}

export interface LibraryListParams {
  search?: string;
  type?: LibraryFileType;
  page?: number;
  pageSize?: number;
}

export interface UploadTicket {
  id: string;
  upload_url: string;
  method: 'PUT';
  headers: Record<string, string>;
}

export interface DownloadLink {
  url: string;
  /** Seconds (5 minutes): open it right away, never cache. */
  expires_in: number;
}

/** Allowed uploads: extension → content type; max 50 MB. */
export const LIBRARY_UPLOAD_RULES = {
  maxBytes: 50 * 1024 * 1024,
  contentTypes: {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
  },
} as const;
