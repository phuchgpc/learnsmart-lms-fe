import {AppShell} from '@astryxdesign/core/AppShell';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {TopNav} from '@astryxdesign/core/TopNav';
import {Outlet} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {primaryRole, useAuth} from '@/features/auth';
import {BrandMark, UserMenu} from '@/shared/components';
import {adminNav} from '@/shared/config/nav.admin';
import {useNavSections} from '@/shared/hooks/useNav';
import {useAccountMenu} from './useAccountMenu';

/** Admin area (desktop-first): permission-filtered side navigation + account bar. */
export function AdminLayout() {
  const {user} = useAuth();
  const role = user && primaryRole(user);
  const sections = useNavSections(adminNav);
  const account = useAccountMenu('admin');

  return (
    <AppShell
      topNav={
        <TopNav
          label={content.auth.userMenu.label}
          endContent={account && <UserMenu {...account} />}
        />
      }
      sideNav={
        <SideNav
          collapsible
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
