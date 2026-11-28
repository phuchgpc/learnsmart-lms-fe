import type {LearningStatus} from '@/shared/model/learningStatus';
import type {ScormVersion} from './runtime';

/**
 * Contract between the SCORM player page (served from the backend origin, next to the
 * package files), the backend and the SPA. See docs/phase2-api-de-xuat.md.
 */

/** The player authenticates with the attempt token from its URL, not with OAuth. */
export const SCORM_TOKEN_HEADER = 'X-Scorm-Token';

/** GET /scorm/attempts/{id}/ — what the player needs to start the SCO. */
export interface ScormAttemptState {
  attempt_id: string;
  version: ScormVersion;
  /** Package entry file (same origin as the player). */
  entry_url: string;
  learner: {id: string; name: string};
  entry: 'ab-initio' | 'resume';
  /** Time spent in earlier sessions, in the version's format. */
  total_time: string;
  /** Values the SCO saved in earlier sessions. */
  cmi: Record<string, string>;
  /** 1.2 mastery score / 2004 scaled passing score from the manifest, if any. */
  passing_score: string | null;
  /** SPA origin allowed to receive progress messages. */
  parent_origin: string;
}

/** POST /scorm/attempts/{id}/commit/ — the lesson progress after applying the commit. */
export interface ScormCommitResult {
  status: LearningStatus;
  percent: number;
}

const SOURCE = 'learnsmart-scorm-player';

/** Player → SPA (postMessage): progress after each commit, or a start-up failure. */
export type PlayerMessage =
  | ({
      source: typeof SOURCE;
      type: 'commit';
      attempt_id: string;
      is_final: boolean;
    } & ScormCommitResult)
  | {source: typeof SOURCE; type: 'error'; attempt_id: string};

export function playerMessage<T extends PlayerMessage['type']>(
  message: Omit<Extract<PlayerMessage, {type: T}>, 'source'>,
): PlayerMessage {
  return {source: SOURCE, ...message} as PlayerMessage;
}

export function isPlayerMessage(data: unknown): data is PlayerMessage {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as {source?: unknown}).source === SOURCE &&
    typeof (data as {type?: unknown}).type === 'string'
  );
}
