import {describe, expect, it} from 'vitest';
import {dimensionProblem, fileProblem, orientationFor} from './background';
import {formatCertificateDate} from './certificateDate';
import {templateFormSchema, toTemplateFields, toTemplateForm} from './schemas';
import type {CertificateFields} from './types';

const FIELDS: CertificateFields = {
  learner_name: {
    x: 0.0969,
    y: 0.448,
    font_size: 46,
    is_bold: true,
    align: 'left',
    color: 'dark',
  },
  employee_code: {
    x: 0.097,
    y: 0.505,
    font_size: 14,
    is_bold: false,
    align: 'left',
    color: 'dark',
    is_shown: true,
    prefix: 'Mã nhân viên: ',
  },
  completion_date: {
    x: 0.5,
    y: 0.83,
    font_size: 14,
    is_bold: false,
    align: 'center',
    color: 'brand',
    format: 'long',
  },
};

describe('certificate background', () => {
  it('accepts A4 proportions in either orientation', () => {
    expect(orientationFor(1754, 1240)).toBe('landscape');
    expect(orientationFor(2480, 3508)).toBe('portrait');
    expect(orientationFor(1920, 1080)).toBeNull();
    expect(orientationFor(0, 100)).toBeNull();
  });

  it('explains what is wrong with a file', () => {
    expect(fileProblem({type: 'image/webp', size: 10})).toBe('type');
    expect(fileProblem({type: 'image/png', size: 11 * 1024 * 1024})).toBe('size');
    expect(fileProblem({type: 'image/jpeg', size: 1024})).toBeNull();
    expect(dimensionProblem(1600, 900)).toBe('ratio');
    expect(dimensionProblem(1123, 794)).toBe('resolution');
    expect(dimensionProblem(1754, 1240)).toBeNull();
  });
});

describe('certificate date', () => {
  it('prints the date in Vietnam time', () => {
    // 29 Nov 2026, 20:00 UTC is already 30 Nov in Vietnam.
    expect(formatCertificateDate('2026-11-29T20:00:00Z', 'numeric')).toBe('30/11/2026');
    expect(formatCertificateDate('2026-11-29T09:30:00Z', 'long')).toBe('Ngày 29 tháng 11 năm 2026');
  });
});

describe('template form', () => {
  it('edits positions as percentages and sends fractions', () => {
    const form = toTemplateForm(FIELDS);
    expect(form.learner_name).toMatchObject({x: 9.7, y: 44.8});
    expect(templateFormSchema.safeParse(form).success).toBe(true);
    expect(toTemplateFields(form)).toEqual({
      ...FIELDS,
      learner_name: {...FIELDS.learner_name, x: 0.097},
    });
  });

  it('rejects sizes and positions out of range', () => {
    const form = toTemplateForm(FIELDS);
    const tooBig = {...form, learner_name: {...form.learner_name, font_size: 120}};
    expect(templateFormSchema.safeParse(tooBig).success).toBe(false);
    const offPage = {...form, completion_date: {...form.completion_date, y: 101}};
    expect(templateFormSchema.safeParse(offPage).success).toBe(false);
  });

  it('keeps the employee code switch and the words before it as typed', () => {
    const form = toTemplateForm(FIELDS);
    expect(form.employee_code).toMatchObject({is_shown: true, prefix: 'Mã nhân viên: ', y: 50.5});
    const hidden = {...form, employee_code: {...form.employee_code, is_shown: false, prefix: ''}};
    expect(toTemplateFields(hidden).employee_code).toMatchObject({is_shown: false, prefix: ''});
    const longPrefix = {...form, employee_code: {...form.employee_code, prefix: 'x'.repeat(41)}};
    expect(templateFormSchema.safeParse(longPrefix).success).toBe(false);
  });
});
