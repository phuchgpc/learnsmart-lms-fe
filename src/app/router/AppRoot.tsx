import {useEffect, useState} from 'react';
import {LinkProvider} from '@astryxdesign/core/Link';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {Outlet} from 'react-router';
import {content} from '@/content/vi';
import {RouterLink} from './RouterLink';
import {useRouteHandles} from './routeHandle';

/**
 * Root route element:
 * - makes every Astryx link (Button/SideNavItem/TopNavItem href…) navigate client-side,
 * - sets document.title from the deepest matched route's `handle.title`,
 * - announces the new page title to screen readers after client-side navigation.
 */
export function AppRoot() {
  const handles = useRouteHandles();
  const pageTitle = handles.findLast(handle => handle.title)?.title;
  const documentTitle = pageTitle
    ? `${pageTitle} · ${content.common.appName}`
    : content.common.appName;

  const [announcement, setAnnouncement] = useState('');
  const [previousTitle, setPreviousTitle] = useState(documentTitle);
  if (documentTitle !== previousTitle) {
    setPreviousTitle(documentTitle);
    setAnnouncement(pageTitle ?? content.common.appName);
  }

  useEffect(() => {
    document.title = documentTitle;
  }, [documentTitle]);

  return (
    <LinkProvider component={RouterLink}>
      <VisuallyHidden as="div" aria-live="polite" aria-atomic="true">
        {announcement}
      </VisuallyHidden>
      <Outlet />
    </LinkProvider>
  );
}
