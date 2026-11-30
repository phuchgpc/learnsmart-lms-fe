import {content} from '@/content/vi';
import {formatDate} from '@/lib/format/date';
import type {DateFormat} from './types';

/** Day, month and year in Vietnam time (SAD 2), whatever the browser's time zone. */
const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

/** The completion date as printed: "29/11/2026" or "Ngày 29 tháng 11 năm 2026". */
export function formatCertificateDate(value: string | number | Date, format: DateFormat): string {
  if (format === 'numeric') return formatDate(value);
  const parts = partsFormatter.formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(candidate => candidate.type === type)?.value ?? 0);
  return content.certificates.date.long(part('day'), part('month'), part('year'));
}
