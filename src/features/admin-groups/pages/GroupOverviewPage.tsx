import {Armchair, BookOpen, CircleCheck, Clock, FolderOpen, Lock} from 'lucide-react';
import {Navigate} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useLibrary} from '@/features/admin-library';
import {usePermissions} from '@/features/auth';
import {useLearners} from '@/features/admin-users';
import {StatGrid, type StatGridProps} from '@/shared/components/data';
import {useGroupCourses} from '../api/queries';
import {useCurrentGroup} from '../hooks/useCurrentGroup';

/** Counts only: page size 1 returns the total without the rows. */
const COUNT_ONLY = {pageSize: 1} as const;

/**
 * Group at a glance (group admins); every number opens the list behind it. Course staff do not
 * get it: their group opens on its courses.
 */
export default function GroupOverviewPage() {
  const group = useCurrentGroup();
  const {can} = usePermissions();
  if (!can('groups.manage')) return <Navigate to={paths.admin.groupCourses(group.id)} replace />;
  return <GroupOverview />;
}

function GroupOverview() {
  const group = useCurrentGroup();
  const copy = content.admin.group.overview;
  usePageTitle(`${copy.pageTitle} · ${group.name}`);

  const active = useLearners({group: group.id, status: 'active', ...COUNT_ONLY});
  const pending = useLearners({group: group.id, status: 'pending', ...COUNT_ONLY});
  const blocked = useLearners({group: group.id, status: 'blocked', ...COUNT_ONLY});
  const courses = useGroupCourses(group.id, COUNT_ONLY);
  const files = useLibrary(group.id, COUNT_ONLY);

  const learnersHref = (status?: string) =>
    `${paths.admin.groupLearners(group.id)}${status ? `?status=${status}` : ''}`;

  const stats: StatGridProps['stats'] = [
    {
      key: 'active',
      label: copy.stats.active,
      value: active.data?.count,
      icon: CircleCheck,
      href: learnersHref('active'),
    },
    {
      key: 'pending',
      label: copy.stats.pending,
      value: pending.data?.count,
      icon: Clock,
      href: learnersHref('pending'),
    },
    {
      key: 'blocked',
      label: copy.stats.blocked,
      value: blocked.data?.count,
      icon: Lock,
      href: learnersHref('blocked'),
    },
    {
      key: 'seats',
      label: copy.stats.seatsLeft,
      value: group.seats_left,
      icon: Armchair,
      href: learnersHref(),
      detail: copy.seatsOf(group.seat_limit),
    },
    {
      key: 'courses',
      label: copy.stats.courses,
      value: courses.data?.count,
      icon: BookOpen,
      href: paths.admin.groupCourses(group.id),
    },
    {
      key: 'files',
      label: copy.stats.files,
      value: files.data?.count,
      icon: FolderOpen,
      href: paths.admin.groupLibrary(group.id),
    },
  ];

  return <StatGrid stats={stats} />;
}
