import {createContext, useContext} from 'react';

/**
 * Places in the learner top bar that a focused page (a lesson) fills with portals: `start` is
 * the left edge, before "Back" (where the logo is elsewhere); `center` is the middle of the bar.
 * The layout owns the elements; null when there are none (any other page).
 */
export interface TopBarSlots {
  start: HTMLElement | null;
  center: HTMLElement | null;
}

export const TopBarSlotContext = createContext<TopBarSlots>({start: null, center: null});

export const useTopBarSlots = () => useContext(TopBarSlotContext);
