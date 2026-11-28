import {AppShell} from '@astryxdesign/core/AppShell';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {TopNav} from '@astryxdesign/core/TopNav';
import {useMemo} from 'react';
import {Outlet} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {primaryRole, useAuth} from '@/features/auth';
import {BrandMark, UserMenu} from '@/shared/components';
import {useGroups} from '@/features/admin-groups';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {adminNavCatalog, adminNavGroups, adminNavOverview} from '@/shared/config/nav.admin';
import {useNavSections} from '@/shared/hooks/useNav';
import {useStoredFlag} from '@/shared/hooks/useStoredFlag';
import {SideNavToggle} from './SideNavToggle';
import {useAccountMenu} from './useAccountMenu';

/**
 * Admin area (desktop-first): permission-filtered side navigation + account bar. The
 * hamburger in the top bar folds the side nav to icons; the choice is remembered.
 */
export function AdminLayout() {
  const {user} = useAuth();
  const role = user && primaryRole(user);
  // Live group list (renames show at once); /me's admin_groups until it loads.
  const groupsQuery = useGroups({pageSize: MAX_PAGE_SIZE});
  const adminGroups = useMemo(
    () => groupsQuery.data?.results.filter(group => group.is_admin) ?? user?.adminGroups ?? [],
    [groupsQuery.data, user?.adminGroups],
  );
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
          label={content.auth.userMenu.label}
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
              heading={content.common.appName}
              subheading={role ? content.common.roles[role] : undefined}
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
