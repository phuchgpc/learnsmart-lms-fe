import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {Outlet} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AppIcon, BrandMark, UserMenu} from '@/shared/components';
import {learnerNav} from '@/shared/config/nav.learner';
import {useNavItems} from '@/shared/hooks/useNav';
import {useAccountMenu} from './useAccountMenu';

/**
 * Learner area (responsive: desktop, tablet, phone). Top navigation; below the
 * mobile breakpoint AppShell folds it into a drawer with a toggle.
 */
export function LearnerLayout() {
  const items = useNavItems(learnerNav);
  const account = useAccountMenu(paths.changePassword);

  return (
    <AppShell
      topNav={
        <TopNav
          label={content.learner.nav.label}
          heading={
            <TopNavHeading
              logo={<BrandMark />}
              heading={content.common.appName}
              headingHref={paths.home}
            />
          }
          startContent={items.map(item => (
            <TopNavItem
              key={item.key}
              label={item.label}
              href={item.to}
              isSelected={item.isSelected}
              icon={<AppIcon icon={item.icon} />}
            />
          ))}
          endContent={account && <UserMenu {...account} />}
        />
      }
    >
      <Outlet />
    </AppShell>
  );
}
