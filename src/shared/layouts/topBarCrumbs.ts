import {createContext, useContext, useEffect} from 'react';

/** What a crumb stands for — picks its icon (the bar draws them; pages only name the kind). */
export type TopBarCrumbKind = 'home' | 'learningPath' | 'course';

export interface TopBarCrumb {
  kind: TopBarCrumbKind;
  label: string;
  /** Omit on the last crumb: the page you are on. */
  href?: string;
}

/** The top bar's breadcrumb; the layout owns it, pages fill it with useTopBarBreadcrumbs. */
export const TopBarCrumbsContext = createContext<(crumbs: readonly TopBarCrumb[] | null) => void>(
  () => undefined,
);

/**
 * Puts a page's breadcrumb in the top bar, replacing the main navigation there while the page
 * is open. Pass `undefined` while the crumbs are not known yet (the navigation stays).
 * Keyed on the crumbs' content, so a new array every render does not re-register.
 */
export function useTopBarBreadcrumbs(crumbs: readonly TopBarCrumb[] | undefined): void {
  const setCrumbs = useContext(TopBarCrumbsContext);
  const key = crumbs ? JSON.stringify(crumbs) : null;
  useEffect(() => {
    if (key === null) return;
    setCrumbs(JSON.parse(key) as TopBarCrumb[]);
    return () => setCrumbs(null);
  }, [key, setCrumbs]);
}
