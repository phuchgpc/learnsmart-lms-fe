import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav} from '@astryxdesign/core/TopNav';
import {useMemo, useState} from 'react';
import {Outlet} from 'react-router';
import {paths} from '@/app/router/paths';
import {useBackHref} from '@/app/router/routeHandle';
import {content} from '@/content/vi';
import {useLearnerAccent} from '@/features/learner';
import {BrandHomeLink, UserMenu} from '@/shared/components';
import {backNav, learnerNav} from '@/shared/config/nav.learner';
import {useNavItems} from '@/shared/hooks/useNav';
import {TopBarBreadcrumbs} from './TopBarBreadcrumbs';
import {TopBarCrumbsContext, type TopBarCrumb} from './topBarCrumbs';
import {TopNavLinks} from './TopNavLinks';
import {useAccountMenu} from './useAccountMenu';

/**
 * Learner area (responsive: desktop, tablet, phone). The top bar is the logo, the account menu
 * and, centered, one of: "Back" on a focused page (a lesson, `handle.back`), the page's
 * breadcrumb (a page that calls useTopBarBreadcrumbs), or "my courses". Below the mobile
 * breakpoint AppShell folds the center into a drawer with a toggle. Certificates and the switch
 * to the admin area (for admins) live in the account menu. The area wears the accent color of
 * the learner's group (see useLearnerAccent).
 */
export function LearnerLayout() {
  useLearnerAccent();
  const backHref = useBackHref();
  const backItems = useNavItems(useMemo(() => (backHref ? backNav(backHref) : []), [backHref]));
  const learnerItems = useNavItems(learnerNav);
  const account = useAccountMenu('learner');
  const [crumbs, setCrumbs] = useState<readonly TopBarCrumb[] | null>(null);

  const center = backHref ? (
    <TopNavLinks items={backItems} />
  ) : crumbs ? (
    <TopBarBreadcrumbs crumbs={crumbs} />
  ) : (
    <TopNavLinks items={learnerItems} />
  );

  return (
    <TopBarCrumbsContext value={setCrumbs}>
      <AppShell
        topNav={
          <TopNav
            label={content.learner.nav.label}
            heading={<BrandHomeLink href={paths.home} size="sm" />}
            centerContent={center}
            endContent={account && <UserMenu {...account} />}
          />
        }
      >
        <Outlet />
      </AppShell>
    </TopBarCrumbsContext>
  );
}
