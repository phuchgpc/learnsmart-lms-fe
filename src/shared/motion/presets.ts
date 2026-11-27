import type {MotionProps} from 'framer-motion';

/**
 * Shared motion presets. `MotionConfig reducedMotion="user"` (AppProviders) turns the
 * movement off for people who ask for reduced motion; opacity still fades.
 */
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Content entering: short rise + fade. */
export const enterUp: MotionProps = {
  initial: {opacity: 0, y: 16},
  animate: {opacity: 1, y: 0},
  transition: {duration: 0.35, ease: EASE_OUT},
};

/** Large media entering: settle from a slight zoom. */
export const revealMedia: MotionProps = {
  initial: {opacity: 0, scale: 1.04},
  animate: {opacity: 1, scale: 1},
  transition: {duration: 0.7, ease: EASE_OUT},
};
