import {Tab, TabList} from '@astryxdesign/core/TabList';
import {matchPath, useLocation} from 'react-router';
import {content} from '@/content/vi';
import {usePermissions} from '@/features/auth';
import {GROUP_TABS} from '../config/groupTabs';

/** Link tabs between a group's pages; the current page decides the selected tab. */
export function GroupTabs({groupId}: {groupId: string}) {
  const {pathname} = useLocation();
  const {can} = usePermissions();
  const tabs = GROUP_TABS.filter(tab => can(tab.requires));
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
