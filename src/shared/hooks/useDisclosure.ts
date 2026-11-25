import {useCallback, useState} from 'react';

/** Open/close state for dialogs, drawers and menus. */
export function useDisclosure(initialIsOpen = false) {
  const [isOpen, setIsOpen] = useState(initialIsOpen);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen(value => !value), []);
  return {isOpen, setIsOpen, open, close, toggle};
}
