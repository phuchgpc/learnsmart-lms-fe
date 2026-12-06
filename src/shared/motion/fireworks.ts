import confetti from 'canvas-confetti';

/** How long the fireworks last, in ms: a lesson gets a short show, a whole course the long one. */
export const FIREWORKS_MS = {lesson: 2500, course: 5000} as const;

/** A new pair of bursts every 250 ms, fewer pieces as the show winds down. */
const BURST_EVERY_MS = 250;
const PIECES_PER_BURST = 50;

const BURST = {
  startVelocity: 30,
  spread: 360,
  ticks: 60,
  // Over the page (the canvas never catches a click), under nothing.
  zIndex: 100,
  // People who ask for less motion get the toast only.
  disableForReducedMotion: true,
} as const;

/** Where bursts go off: a band on the left and one on the right of the screen. */
const SIDES = [
  [0.1, 0.3],
  [0.7, 0.9],
] as const;

const between = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Fireworks over the whole screen (Magic UI "Fireworks", in the library's own rainbow colors):
 * bursts go off on both sides for `durationMs`, thinning out towards the end. Returns a function
 * that stops them at once.
 */
export function launchFireworks(durationMs: number): () => void {
  const end = Date.now() + durationMs;
  const timer = window.setInterval(() => {
    const left = end - Date.now();
    if (left <= 0) {
      window.clearInterval(timer);
      return;
    }
    const particleCount = PIECES_PER_BURST * (left / durationMs);
    for (const [min, max] of SIDES) {
      void confetti({
        ...BURST,
        particleCount,
        origin: {x: between(min, max), y: Math.random() - 0.2},
      });
    }
  }, BURST_EVERY_MS);
  return () => {
    window.clearInterval(timer);
    confetti.reset();
  };
}
