import {AppShell} from '@astryxdesign/core/AppShell';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {TopNav} from '@astryxdesign/core/TopNav';
import {useMemo} from 'react';
import {Outlet} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {primaryRole, useAuth} from '@/features/auth';
import {BrandMark, UserMenu} from '@/shared/components';
import {useAdministeredGroups} from '@/features/admin-groups';
import {adminNavCatalog, adminNavGroups, adminNavOverview} from '@/shared/config/nav.admin';
import {useNavSections} from '@/shared/hooks/useNav';
import {useStoredFlag} from '@/shared/hooks/useStoredFlag';
import {SideNavToggle} from './SideNavToggle';
import {useAccountMenu} from './useAccountMenu';

/**
 * Admin area (desktop-first): permission-filtered side navigation + top bar (hamburger and
 * account menu — which also switches to the learning area for admins who are learners too).
 * The hamburger folds the side nav to icons; the choice is remembered.
 */
export function AdminLayout() {
  const {user} = useAuth();
  const role = user && primaryRole(user);
  const adminGroups = useAdministeredGroups();
  const navConfig = useMemo(
    () => [adminNavOverview, adminNavGroups(adminGroups), ...adminNavCatalog],
    [adminGroups],
  );
  const sections = useNavSections(navConfig);
  const account = useAccountMenu('admin');
  const [isNavCollapsed, setIsNavCollapsed] = useStoredFlag('learnsmart.admin-nav-collapsed');

  return (
    <AppShell
      topNav={
        <TopNav
          label={content.common.areas.label}
          heading={
            <SideNavToggle isCollapsed={isNavCollapsed} onCollapsedChange={setIsNavCollapsed} />
          }
          endContent={account && <UserMenu {...account} />}
        />
      }
      sideNav={
        <SideNav
          collapsible={{
            isCollapsed: isNavCollapsed,
            onCollapsedChange: setIsNavCollapsed,
            hasButton: false,
          }}
          header={
            <SideNavHeading
              icon={<BrandMark />}
              heading={role ? content.common.roles[role] : content.common.appName}
              // subheading={role ? content.common.appName : undefined}
              headingHref={paths.admin.root}
            />
          }
        >
          {sections.map(section => (
            <SideNavSection key={section.key} title={section.title}>
              {section.items.map(item => (
                <SideNavItem
                  key={item.key}
                  label={item.label}
                  icon={item.icon}
                  href={item.to}
                  isSelected={item.isSelected}
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
    >
      <Outlet />
    </AppShell>
  );
}
