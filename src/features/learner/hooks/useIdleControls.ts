import {useEffect, useState, type RefObject} from 'react';

/** How long the controls stay up after the last sign of life while a video plays. */
const IDLE_MS = 2500;

const WAKE_EVENTS = ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'focusin'] as const;

/**
 * Whether the player's controls show — like YouTube: always while the video is paused, and
 * while it plays until the pointer rests, no key is pressed and nothing is touched for a
 * moment. Any such sign of life brings them back; leaving the player hides them at once.
 * `target` is the element the pointer and keys are watched on (the player stage).
 */
export function useIdleControls(
  target: RefObject<HTMLElement | null>,
  isPlaying: boolean,
  idleMs = IDLE_MS,
): boolean {
  const [isAwake, setIsAwake] = useState(true);

  useEffect(() => {
    const element = target.current;
    if (!element || !isPlaying) return;

    let timer: number | undefined;
    const wake = () => {
      window.clearTimeout(timer);
      setIsAwake(true);
      timer = window.setTimeout(() => setIsAwake(false), idleMs);
    };
    const sleep = () => {
      window.clearTimeout(timer);
      setIsAwake(false);
    };

    wake();
    WAKE_EVENTS.forEach(name => element.addEventListener(name, wake));
    element.addEventListener('pointerleave', sleep);
    return () => {
      window.clearTimeout(timer);
      WAKE_EVENTS.forEach(name => element.removeEventListener(name, wake));
      element.removeEventListener('pointerleave', sleep);
    };
  }, [target, isPlaying, idleMs]);

  return !isPlaying || isAwake;
}
