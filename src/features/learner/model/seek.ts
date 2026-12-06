/** Seeking rules of the video player (pure, so they can be tested). */

/**
 * How far ahead of the furthest point reached counts as ordinary playback rather than a jump
 * (timeupdate events arrive about every quarter second).
 */
export const SEEK_TOLERANCE_SECONDS = 1.5;

export interface SeekLimits {
  /** Length of the video; unknown (NaN) until its metadata has loaded. */
  duration: number;
  /** Furthest second the learner has reached. */
  reach: number;
  /** A required video: no skipping ahead of `reach`. */
  isLocked: boolean;
}

/** Where a seek to `target` lands: inside the video, and — when locked — not past `reach`. */
export function clampSeek(target: number, {duration, reach, isLocked}: SeekLimits): number {
  const end = Number.isFinite(duration) ? duration : Infinity;
  const limit = isLocked ? Math.min(end, reach) : end;
  return Math.min(Math.max(0, target), limit);
}

/**
 * The furthest point after playback reached `time`: it moves on with normal playback, never
 * with a jump (a seek of more than the tolerance past the old point leaves it where it was).
 */
export function advanceReach(reach: number, time: number): number {
  return time > reach && time - reach <= SEEK_TOLERANCE_SECONDS ? time : reach;
}

/**
 * Whether a seek event landed somewhere a locked video does not allow, so the player has to
 * put the playhead back at `reach`.
 */
export function isForbiddenJump(time: number, reach: number): boolean {
  return time > reach + SEEK_TOLERANCE_SECONDS;
}
