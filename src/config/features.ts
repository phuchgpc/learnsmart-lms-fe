import {env} from './env';

/**
 * Areas whose backend endpoints do not exist yet. They run on the mock backend
 * (`VITE_API_MOCK=true`) and stay hidden against the real one, so a user never meets a page
 * that can only fail. Turn one on here when its endpoints ship.
 *
 * Shipped (always on): certificates, course settings, course reports and the learners table of a
 * course (`/groups/{g}/courses/{c}/report/` and `/learners/`).
 */
export const features = {
  /** The global `/dashboard/` and the per-learner progress page (`/learners/{id}/progress/`). */
  dashboard: env.useMock,
} as const;
