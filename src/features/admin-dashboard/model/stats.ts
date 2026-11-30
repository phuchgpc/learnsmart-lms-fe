import type {ProgressCounts} from './types';

/** `count` as a whole percentage of `total` (0 when there is nothing to count). */
export function share(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

/** Share of enrollments (or learners) that completed. */
export const completionRate = (progress: ProgressCounts) =>
  share(progress.completed, progress.total);
