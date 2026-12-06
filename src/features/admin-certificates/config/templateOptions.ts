import type {BadgeProps} from '@astryxdesign/core/Badge';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Award,
  LayoutTemplate,
  type LucideIcon,
} from 'lucide-react';
import {content} from '@/content/vi';
import {formatCertificateDate} from '../model/certificateDate';
import {
  DATE_FORMATS,
  TEXT_ALIGNS,
  TEXT_COLORS,
  type CertificateFieldKey,
  type CertificateFields,
  type TemplateKind,
  type TextAlign,
  type TextColor,
} from '../model/types';

const copy = content.certificates;

export const ALL = 'all';

/** Template kind → badge (icon + text). A course's own template stands out in LS orange. */
export const TEMPLATE_KIND_STYLES: Record<
  TemplateKind,
  {icon: LucideIcon; badge: BadgeProps['variant']; label: string}
> = {
  custom: {icon: Award, badge: 'brand', label: copy.kinds.custom},
  default: {icon: LayoutTemplate, badge: 'neutral', label: copy.kinds.default},
};

export const TEMPLATE_KIND_FILTER_OPTIONS = [
  {value: ALL, label: copy.allTemplates},
  {value: 'custom', label: copy.kinds.custom},
  {value: 'default', label: copy.kinds.default},
];

export const ALIGN_OPTIONS: {value: TextAlign; label: string; icon: LucideIcon}[] = TEXT_ALIGNS.map(
  align => ({
    value: align,
    label: copy.editor.aligns[align],
    icon: {left: AlignLeft, center: AlignCenter, right: AlignRight}[align],
  }),
);

export const COLOR_OPTIONS: {value: TextColor; label: string}[] = TEXT_COLORS.map(color => ({
  value: color,
  label: copy.editor.colors[color],
}));

/** Date formats, each shown with today's date as it would print. */
export const dateFormatOptions = (today: Date) =>
  DATE_FORMATS.map(format => ({
    value: format,
    label: copy.editor.dateFormats[format],
    description: formatCertificateDate(today, format),
  }));

/** How each color is painted in the preview (theme utilities, no raw values). */
export const TEXT_FILL_CLASS: Record<TextColor, string> = {
  dark: 'fill-black',
  light: 'fill-white',
  brand: 'fill-ls-orange',
};

/** SVG `text-anchor` per alignment (same anchor as the PDF). */
export const TEXT_ANCHOR: Record<TextAlign, 'start' | 'middle' | 'end'> = {
  left: 'start',
  center: 'middle',
  right: 'end',
};

/** The variables, in the order the editor lists them. */
export const FIELD_ORDER: readonly CertificateFieldKey[] = [
  'learner_name',
  'employee_code',
  'completion_date',
];

/** Is the field printed at all? The employee code can be switched off. */
export const isFieldShown = (
  fields: {employee_code: Pick<CertificateFields['employee_code'], 'is_shown'>},
  key: CertificateFieldKey,
) => key !== 'employee_code' || fields.employee_code.is_shown;
