import {Tab, TabList} from '@astryxdesign/core/TabList';
import {matchPath, useLocation} from 'react-router';
import {content} from '@/content/vi';
import {usePermissions} from '@/features/auth';
import type {GroupRights} from '@/features/auth/model/permissions';
import {tabsFor} from '../config/groupTabs';

/** Link tabs between a group's pages; the current page decides the selected tab. */
export function GroupTabs({groupId, rights}: {groupId: string; rights: GroupRights}) {
  const {pathname} = useLocation();
  const {can} = usePermissions();
  const tabs = tabsFor(rights, can);
  const selected =
    tabs.find(tab => matchPath({path: tab.href(groupId), end: Boolean(tab.isExact)}, pathname))
      ?.key ??
    tabs[0]?.key ??
    '';

  return (
    <TabList
      value={selected}
      onChange={() => undefined}
      hasDivider
      role="navigation"
      aria-label={content.admin.group.tabsLabel}
    >
      {tabs.map(tab => (
        <Tab key={tab.key} value={tab.key} label={tab.label} href={tab.href(groupId)} />
      ))}
    </TabList>
  );
}
