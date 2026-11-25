/** Dates are stored in UTC and shown in Vietnam time (SAD 2 — technical conventions). */
const LOCALE = 'vi-VN';
const TIME_ZONE = 'Asia/Ho_Chi_Minh';

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

type DateInput = string | number | Date;

export function formatDate(value: DateInput): string {
  return dateFormatter.format(new Date(value));
}

export function formatDateTime(value: DateInput): string {
  return dateTimeFormatter.format(new Date(value));
}
