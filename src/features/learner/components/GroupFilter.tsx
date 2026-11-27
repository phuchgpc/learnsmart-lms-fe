import {Tab, TabList} from '@astryxdesign/core/TabList';
import {content} from '@/content/vi';

export const ALL_GROUPS = 'all';

export interface GroupFilterProps {
  groups: readonly {id: string; name: string}[];
  value: string;
  onChange: (groupId: string) => void;
}

/** Narrows the dashboard to one group. Only shown to learners in several groups. */
export function GroupFilter({groups, value, onChange}: GroupFilterProps) {
  return (
    <TabList value={value} onChange={onChange} hasDivider>
      <Tab value={ALL_GROUPS} label={content.learner.dashboard.allGroups} />
      {groups.map(group => (
        <Tab key={group.id} value={group.id} label={group.name} />
      ))}
    </TabList>
  );
}
