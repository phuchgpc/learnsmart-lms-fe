/**
 * SCORM time formats.
 * - SCORM 1.2 CMITimespan: `HHHH:MM:SS.SS` (hours 2–4 digits, optional 1–2 decimals).
 * - SCORM 2004 timeinterval: ISO 8601 duration, e.g. `PT1H5M30.5S` (`P1DT2H` …; no weeks).
 */

const TIMESPAN_12 = /^(\d{2,4}):([0-5]\d):([0-5]\d)(\.\d{1,2})?$/;
const DURATION_2004 =
  /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d{1,2})?)S)?)?$/;

/** Seconds in a CMITimespan, or null when malformed. */
export function parseTimespan12(value: string): number | null {
  const match = TIMESPAN_12.exec(value);
  if (!match) return null;
  const [, hours = '0', minutes = '0', seconds = '0', fraction = ''] = match;
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds) + Number(fraction || 0);
}

/** Seconds in an ISO 8601 duration (years = 365 d, months = 30 d), or null when malformed. */
export function parseDuration2004(value: string): number | null {
  const match = DURATION_2004.exec(value);
  // "P" and "PT" alone are not valid durations.
  if (!match || value === 'P' || value.endsWith('T')) return null;
  const [, years, months, days, hours, minutes, seconds] = match.map(part => Number(part ?? 0));
  return (
    (years ?? 0) * 31_536_000 +
    (months ?? 0) * 2_592_000 +
    (days ?? 0) * 86_400 +
    (hours ?? 0) * 3600 +
    (minutes ?? 0) * 60 +
    (seconds ?? 0)
  );
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/** `HHHH:MM:SS.SS` (hours capped at 9999). */
export function formatTimespan12(totalSeconds: number): string {
  const centis = Math.round(Math.max(0, totalSeconds) * 100);
  const hours = Math.min(9999, Math.floor(centis / 360_000));
  const minutes = Math.floor((centis % 360_000) / 6000);
  const seconds = Math.floor((centis % 6000) / 100);
  return `${pad(hours, 4)}:${pad(minutes)}:${pad(seconds)}.${pad(centis % 100)}`;
}

/** `PT#H#M#S` with up to 2 decimals on the seconds. */
export function formatDuration2004(totalSeconds: number): string {
  const centis = Math.round(Math.max(0, totalSeconds) * 100);
  const hours = Math.floor(centis / 360_000);
  const minutes = Math.floor((centis % 360_000) / 6000);
  const seconds = (centis % 6000) / 100;
  return `PT${hours}H${minutes}M${Number(seconds.toFixed(2))}S`;
}
