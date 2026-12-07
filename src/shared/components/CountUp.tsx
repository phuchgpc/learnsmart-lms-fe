import {useEffect} from 'react';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {animate, m, useMotionValue, useReducedMotion, useTransform} from 'framer-motion';

export interface CountUpProps {
  /** The number it settles on. A new value counts on from where it is. */
  value: number;
  /** How the (whole) number reads as text: `formatPercent` → "72%". */
  format: (value: number) => string;
  /** Seconds the count takes. */
  duration?: number;
  /** Seconds to wait before it starts, so the page has settled. */
  delay?: number;
}

/**
 * A number that counts up from 0 when it first appears. Screen readers get the final value
 * only (never the numbers on the way), and people who ask for less motion get it at once.
 */
export function CountUp({value, format, duration = 1.4, delay = 0.2}: CountUpProps) {
  const isReduced = useReducedMotion();
  const count = useMotionValue(isReduced ? value : 0);
  const text = useTransform(count, latest => format(Math.round(latest)));

  useEffect(() => {
    if (isReduced) {
      count.set(value);
      return;
    }
    const controls = animate(count, value, {duration, delay, ease: 'easeOut'});
    return () => controls.stop();
  }, [count, value, duration, delay, isReduced]);

  return (
    <>
      <VisuallyHidden>{format(value)}</VisuallyHidden>
      <m.span aria-hidden>{text}</m.span>
    </>
  );
}
