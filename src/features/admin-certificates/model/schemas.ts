import {z} from 'zod';
import {content} from '@/content/vi';
import {
  DATE_FORMATS,
  EMPLOYEE_CODE_PREFIX_MAX,
  FONT_SIZE_LIMITS,
  TEXT_ALIGNS,
  TEXT_COLORS,
  type CertificateField,
  type CertificateFields,
} from './types';

/**
 * Template editor form. Positions are percentages (0–100, one decimal) for the sliders; the
 * API takes fractions of the page.
 */

const percent = z.number().min(0).max(100);

const fieldSchema = z.object({
  x: percent,
  y: percent,
  font_size: z.number().int().min(FONT_SIZE_LIMITS.min).max(FONT_SIZE_LIMITS.max),
  is_bold: z.boolean(),
  align: z.enum(TEXT_ALIGNS),
  color: z.enum(TEXT_COLORS),
});

export const templateFormSchema = z.object({
  learner_name: fieldSchema,
  employee_code: fieldSchema.extend({
    is_shown: z.boolean(),
    // Not trimmed: a trailing space separates it from the code.
    prefix: z
      .string()
      .max(
        EMPLOYEE_CODE_PREFIX_MAX,
        content.certificates.editor.prefixTooLong(EMPLOYEE_CODE_PREFIX_MAX),
      ),
  }),
  completion_date: fieldSchema.extend({format: z.enum(DATE_FORMATS)}),
});
export type TemplateFormValues = z.infer<typeof templateFormSchema>;
export type FieldFormValues = z.infer<typeof fieldSchema>;

/** Fraction → percent with one decimal (0.4825 → 48.3). */
export const toPercent = (fraction: number) => Math.round(fraction * 1000) / 10;
/** Percent → fraction, keeping that one decimal (48.3 → 0.483). */
export const toFraction = (value: number) => Math.round(value * 10) / 1000;

const fieldToForm = (field: CertificateField): FieldFormValues => ({
  ...field,
  x: toPercent(field.x),
  y: toPercent(field.y),
});

const fieldFromForm = (field: FieldFormValues): CertificateField => ({
  ...field,
  x: toFraction(field.x),
  y: toFraction(field.y),
});

export function toTemplateForm(fields: CertificateFields): TemplateFormValues {
  return {
    learner_name: fieldToForm(fields.learner_name),
    employee_code: {
      ...fieldToForm(fields.employee_code),
      is_shown: fields.employee_code.is_shown,
      prefix: fields.employee_code.prefix,
    },
    completion_date: {
      ...fieldToForm(fields.completion_date),
      format: fields.completion_date.format,
    },
  };
}

export function toTemplateFields(values: TemplateFormValues): CertificateFields {
  return {
    learner_name: fieldFromForm(values.learner_name),
    employee_code: {
      ...fieldFromForm(values.employee_code),
      is_shown: values.employee_code.is_shown,
      prefix: values.employee_code.prefix,
    },
    completion_date: {
      ...fieldFromForm(values.completion_date),
      format: values.completion_date.format,
    },
  };
}
