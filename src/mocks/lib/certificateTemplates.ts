import type {
  CertificateFields,
  CertificateTemplate,
} from '@/features/admin-certificates/model/types';
import type {CourseRecord} from '../data/records';
import {db, findUser} from '../db';
import {renderDefaultBackground, type CertificateTemplateData} from './certificatePdf';

/**
 * Certificate templates (proposed catalog API §7): a course's own template, or the system's
 * default one — a background drawn for the course, with the fields placed in its blanks.
 */

/** The employee code line of the default template (printed for learners who have a code). */
export const DEFAULT_EMPLOYEE_CODE_FIELD: CertificateFields['employee_code'] = {
  x: 0.097,
  y: 0.505,
  font_size: 14,
  is_bold: false,
  align: 'left',
  color: 'dark',
  is_shown: true,
  prefix: 'Mã nhân viên: ',
};

/** Where the default background leaves room for the name, the employee code and the date. */
export const DEFAULT_CERTIFICATE_FIELDS: CertificateFields = {
  learner_name: {x: 0.097, y: 0.448, font_size: 46, is_bold: true, align: 'left', color: 'dark'},
  employee_code: DEFAULT_EMPLOYEE_CODE_FIELD,
  completion_date: {
    x: 0.097,
    y: 0.835,
    font_size: 14,
    is_bold: false,
    align: 'left',
    color: 'dark',
    format: 'numeric',
  },
};

/** Default backgrounds by course id + title (memory only: object URLs die with the page). */
const defaultBackgrounds = new Map<string, Promise<string>>();

function defaultBackgroundUrl(course: CourseRecord): Promise<string> {
  if (typeof document === 'undefined') {
    return Promise.resolve('/mock/certificates/default-background.png');
  }
  const key = `${course.id}\n${course.title}`;
  let url = defaultBackgrounds.get(key);
  if (!url) {
    url = renderDefaultBackground(course.title).then(blob => URL.createObjectURL(blob));
    defaultBackgrounds.set(key, url);
  }
  return url;
}

export const templateRecordOf = (courseId: string) =>
  db.certificateTemplates.find(template => template.course_id === courseId);

/** What a certificate of this course is drawn from. */
export async function effectiveTemplate(course: CourseRecord): Promise<CertificateTemplateData> {
  const record = templateRecordOf(course.id);
  return record
    ? {
        background_url: record.background_url,
        orientation: record.orientation,
        fields: record.fields,
      }
    : {
        background_url: await defaultBackgroundUrl(course),
        orientation: 'landscape',
        fields: DEFAULT_CERTIFICATE_FIELDS,
      };
}

export async function toCertificateTemplate(course: CourseRecord): Promise<CertificateTemplate> {
  const record = templateRecordOf(course.id);
  const editor = record && findUser(record.updated_by);
  return {
    course: {
      id: course.id,
      title: course.title,
      status: course.published_at ? 'published' : 'draft',
    },
    is_default: !record,
    ...(await effectiveTemplate(course)),
    issued_count: db.certificates.filter(c => c.course_id === course.id).length,
    updated_at: record?.updated_at ?? null,
    updated_by: editor ? {id: editor.id, full_name: editor.full_name} : null,
  };
}

/** Largest side kept for an uploaded background (mock: small enough for localStorage). */
const STORED_LONG_SIDE = 1400;

/**
 * An uploaded background as the mock keeps it, with its decoded size. In a browser: a
 * downscaled JPEG data URL (survives a reload). In Node (contract tests): an object URL, and
 * the size is unknown.
 */
export async function storeBackground(
  file: File,
): Promise<{url: string; width: number | null; height: number | null}> {
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    return {url: URL.createObjectURL(file), width: null, height: null};
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, STORED_LONG_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const result = {
    url: canvas.toDataURL('image/jpeg', 0.82),
    width: bitmap.width,
    height: bitmap.height,
  };
  bitmap.close();
  return result;
}
