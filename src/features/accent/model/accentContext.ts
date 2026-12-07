import {createContext} from 'react';
import type {AccentSource} from './source';

/** Lets a page or layout ask for an accent (null = none: the default). */
export const AccentContext = createContext<(source: AccentSource | null) => void>(() => undefined);
