import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs';
import {ShieldX} from 'lucide-react';
import {matchPath, Navigate, Outlet, useLocation, useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {useAccentSource} from '@/features/accent';
import {hasErrorCode} from '@/lib/api/errors';
import {
  ErrorState,
  LoadingState,
  NotFoundState,
  PageFrame,
  StateMessage,
} from '@/shared/components';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useGroup} from '../api/queries';
import {GroupEditDialog} from '../components/GroupEditDialog';
import {GroupHeader} from '../components/GroupHeader';
import {GroupTabs} from '../components/GroupTabs';
import type {GroupOutletContext} from '../hooks/useCurrentGroup';
import {groupRights} from '../model/rights';

/**
 * One group's management area: header + tabs; tab pages get the group from the outlet.
 * The area wears the group's accent color. Group admins manage the group itself; course staff
 * only get the tabs of their work (courses, learning paths).
 */
export default function GroupLayout() {
  const {groupId = ''} = useParams();
  const copy = content.admin;
  const {data: group, isPending, error, refetch} = useGroup(groupId);
  const editDialog = useDisclosure();
  const {pathname} = useLocation();
  // The group's pages wear its accent color: black while it loads, then its color (or the default).
  useAccentSource(isPending, group?.accent_color);

  if (isPending) return <LoadingState />;
  if (hasErrorCode(error, 'group_not_found')) {
    return (
      <NotFoundState
        title={copy.groups.notFound.title}
        description={copy.groups.notFound.description}
        backHref={paths.admin.groups}
        backLabel={copy.nav.allGroups}
      />
    );
  }
  if (error || !group) {
    return (
      <PageFrame>
        <ErrorState error={error} headingLevel={1} onRetry={() => void refetch()} />
      </PageFrame>
    );
  }
  if (!group.is_admin && !group.is_staff) {
    return (
      <StateMessage
        icon={ShieldX}
        headingLevel={1}
        title={copy.groups.notAdmin.title}
        description={copy.groups.notAdmin.description}
      />
    );
  }

  // Course staff only work on the group's courses and learning paths: other tabs are for the
  // group admin, so a staff member landing anywhere else is sent to the courses.
  const isStaffOnly = !group.is_admin;
  const coursesPath = paths.admin.groupCourses(group.id);
  const staffPaths = [coursesPath, paths.admin.groupLearningPaths(group.id)];
  if (isStaffOnly && !staffPaths.some(path => matchPath({path, end: false}, pathname))) {
    return <Navigate to={coursesPath} replace />;
  }

  return (
    <PageFrame width="wide" gap={6}>
      <Breadcrumbs label={copy.group.breadcrumbLabel}>
        <BreadcrumbItem href={paths.admin.groups}>{copy.groups.pageTitle}</BreadcrumbItem>
        <BreadcrumbItem isCurrent>{group.name}</BreadcrumbItem>
      </Breadcrumbs>
      <GroupHeader
        group={group}
        onEdit={group.is_admin ? editDialog.open : undefined}
        hasSeats={group.is_admin}
      />
      <GroupTabs groupId={group.id} rights={groupRights(group)} />
      <Outlet context={{group} satisfies GroupOutletContext} />
      {group.is_admin && (
        <GroupEditDialog
          group={group}
          isOpen={editDialog.isOpen}
          onOpenChange={editDialog.setIsOpen}
        />
      )}
    </PageFrame>
  );
}
