import {useState} from 'react';

/**
 * Runs `reset` during render each time `isOpen` turns true, so a dialog starts clean
 * without an effect-driven extra render (React's "adjust state when a prop changes").
 * `reset` may only set state of the calling component.
 */
export function useResetOnOpen(isOpen: boolean, reset: () => void): void {
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) reset();
  }
}
