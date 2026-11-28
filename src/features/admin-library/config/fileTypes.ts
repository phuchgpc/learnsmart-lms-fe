import {
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  type LucideIcon,
} from 'lucide-react';
import {content} from '@/content/vi';
import {LIBRARY_UPLOAD_RULES, type LibraryFileType} from '../model/types';

const TYPE_ICONS: Record<LibraryFileType, LucideIcon> = {
  pdf: FileText,
  word: FileText,
  excel: FileSpreadsheet,
  powerpoint: Presentation,
  image: FileImage,
};

const TYPE_PATTERNS: Record<LibraryFileType, RegExp> = {
  pdf: /pdf/,
  word: /msword|wordprocessingml/,
  excel: /ms-excel|spreadsheetml/,
  powerpoint: /ms-powerpoint|presentationml/,
  image: /^image\//,
};

export const FILE_TYPES = Object.keys(TYPE_ICONS) as LibraryFileType[];

export const ALL_TYPES = 'all';

export const TYPE_FILTER_OPTIONS = [
  {value: ALL_TYPES, label: content.admin.library.allTypes},
  ...FILE_TYPES.map(type => ({value: type, label: content.admin.library.types[type]})),
];

export function fileTypeOf(contentType: string): LibraryFileType | null {
  return FILE_TYPES.find(type => TYPE_PATTERNS[type].test(contentType)) ?? null;
}

export function fileIconFor(contentType: string): LucideIcon {
  const type = fileTypeOf(contentType);
  return type ? TYPE_ICONS[type] : File;
}

/** Content type the backend expects for a file name (by extension); null if not allowed. */
export function contentTypeFor(filename: string): string | null {
  const extension = filename.split('.').pop()?.toLowerCase() ?? '';
  return (LIBRARY_UPLOAD_RULES.contentTypes as Record<string, string>)[extension] ?? null;
}

export const ACCEPTED_EXTENSIONS = Object.keys(LIBRARY_UPLOAD_RULES.contentTypes)
  .map(extension => `.${extension}`)
  .join(',');
