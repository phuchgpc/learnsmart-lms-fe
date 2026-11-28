import type {LearningStatus} from '@/shared/model/learningStatus';
import type {ScormVersion} from './runtime';

/**
 * Lesson progress from SCORM data — the rule the LMS applies to each commit (the mock
 * backend uses it; the real one should match):
 * - 1.2: `passed` / `completed` → completed; anything else after launch → in progress.
 * - 2004: completed (or passed) and not failed → completed; otherwise in progress.
 * Percent: 100 when completed, else 2004's `progress_measure` (0–1), else 0.
 */
export function lessonProgressFromCmi(
  version: ScormVersion,
  cmi: Record<string, string | undefined>,
): {status: LearningStatus; percent: number} {
  if (version === '1.2') {
    const status = cmi['cmi.core.lesson_status'];
    const isDone = status === 'passed' || status === 'completed';
    return {status: isDone ? 'completed' : 'in_progress', percent: isDone ? 100 : 0};
  }

  const success = cmi['cmi.success_status'];
  const isDone =
    success !== 'failed' && (cmi['cmi.completion_status'] === 'completed' || success === 'passed');
  if (isDone) return {status: 'completed', percent: 100};
  const measure = Number(cmi['cmi.progress_measure']);
  const percent = Number.isFinite(measure)
    ? Math.round(Math.min(1, Math.max(0, measure)) * 100)
    : 0;
  return {status: 'in_progress', percent: Math.min(percent, 99)};
}
