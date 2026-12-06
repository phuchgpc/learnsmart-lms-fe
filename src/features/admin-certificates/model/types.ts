import type {CourseStatus, PersonRef} from '@/features/admin-catalog/model/types';

/**
 * Certificate template per course (proposed, docs/catalog-api-de-xuat.md §7; SAD 1.2, 5.7: the
 * master admin uploads it). A background image the size of an A4 page, plus where the variables
 * go: the learner's name, their employee code (optional) and the completion date.
 */

export const CERTIFICATE_FIELD_KEYS = ['learner_name', 'employee_code', 'completion_date'] as const;
export type CertificateFieldKey = (typeof CERTIFICATE_FIELD_KEYS)[number];

export const TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export type TextAlign = (typeof TEXT_ALIGNS)[number];

/** Text colors the backend can print: near-black, white (dark backgrounds), LS orange. */
export const TEXT_COLORS = ['dark', 'light', 'brand'] as const;
export type TextColor = (typeof TEXT_COLORS)[number];

/** `numeric` "29/11/2026", `long` "Ngày 29 tháng 11 năm 2026". */
export const DATE_FORMATS = ['numeric', 'long'] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];

export type PageOrientation = 'landscape' | 'portrait';

/** A4 in PDF points; field positions are fractions of these. */
export const PAGE_POINTS: Record<PageOrientation, {width: number; height: number}> = {
  landscape: {width: 842, height: 595},
  portrait: {width: 595, height: 842},
};

export interface CertificateField {
  /** 0–1 of the page width: where the text starts, is centred or ends (see `align`). */
  x: number;
  /** 0–1 of the page height: the vertical middle of the line. */
  y: number;
  /** Points; a long name shrinks to fit the page (to 60% at most). */
  font_size: number;
  is_bold: boolean;
  align: TextAlign;
  color: TextColor;
}

/** The employee code line: printed only when switched on and the learner has a code. */
export interface EmployeeCodeField extends CertificateField {
  is_shown: boolean;
  /** Printed right before the code ("Mã nhân viên: "); '' = the code alone. */
  prefix: string;
}

export const EMPLOYEE_CODE_PREFIX_MAX = 40;

export interface CertificateFields {
  learner_name: CertificateField;
  employee_code: EmployeeCodeField;
  completion_date: CertificateField & {format: DateFormat};
}

export interface CertificateTemplate {
  course: {id: string; title: string; status: CourseStatus};
  /** No template uploaded: the system design is used (not editable). */
  is_default: boolean;
  /** Short-lived URL of the background image. */
  background_url: string;
  /** Read from the background's proportions. */
  orientation: PageOrientation;
  fields: CertificateFields;
  /** Certificates of the course so far: they use the current template when downloaded. */
  issued_count: number;
  updated_at: string | null;
  updated_by: PersonRef | null;
}

export type TemplateKind = 'custom' | 'default';

/** One course in the template list. A type alias so table rows satisfy `Record<string, unknown>`. */
export type CertificateTemplateSummary = {
  course_id: string;
  course_title: string;
  course_status: CourseStatus;
  thumbnail_url: string | null;
  is_default: boolean;
  issued_count: number;
  updated_at: string | null;
};

export interface TemplateListParams {
  search?: string;
  template?: TemplateKind;
  page?: number;
  pageSize?: number;
}

export interface TemplateInput {
  /** Required while the course uses the default template; otherwise keeps the current one. */
  background?: File;
  fields: CertificateFields;
}

/** SAD NFR: print quality. PNG / JPEG, A4 proportions (√2 ± 3%), long side ≥ 1600 px. */
export const BACKGROUND_RULES = {
  accept: ['image/png', 'image/jpeg'],
  maxBytes: 10 * 1024 * 1024,
  minLongSide: 1600,
  ratioTolerance: 0.03,
} as const;

export const FONT_SIZE_LIMITS = {min: 8, max: 96} as const;
