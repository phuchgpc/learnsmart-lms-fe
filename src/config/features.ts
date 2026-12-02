import {env} from './env';

/**
 * Areas whose backend endpoints do not exist yet (see docs/LMS-bao-cao-tien-do.md). They run on
 * the mock backend (`VITE_API_MOCK=true`) and stay hidden against the real one, so a user never
 * meets a page that can only fail. Turn one on here when its endpoints ship.
 */
export const features = {
  /** `/dashboard/` and the course / learner reports (BE-31). */
  dashboard: env.useMock,
  /** `/me/certificates/` and the course certificate (BE-30). */
  certificates: env.useMock,
} as const;
