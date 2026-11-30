const LOCALE = 'vi-VN';

const UNITS = ['B', 'KB', 'MB', 'GB'] as const;

/** File size for people: 1 048 576 → "1 MB", 24 576 → "24 KB". */
export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = value >= 10 || unit === 0 ? 0 : 1;
  return `${new Intl.NumberFormat(LOCALE, {maximumFractionDigits: digits}).format(value)} ${UNITS[unit]}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE).format(value);
}

/** A 0–100 value as a percentage: 52 → "52%". */
export function formatPercent(value: number): string {
  return new Intl.NumberFormat(LOCALE, {style: 'percent', maximumFractionDigits: 0}).format(
    value / 100,
  );
}

/** A length in seconds as a clock: 21 → "0:21", 3723 → "1:02:03". */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}
