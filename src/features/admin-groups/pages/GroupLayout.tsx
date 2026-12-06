import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs';
import {ShieldX} from 'lucide-react';
import {matchPath, Navigate, Outlet, useLocation, useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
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

/** One group's management area: header + tabs; tab pages get the group from the outlet. */
export default function GroupLayout() {
  const {groupId = ''} = useParams();
  const copy = content.admin;
  const {data: group, isPending, error, refetch} = useGroup(groupId);
  const editDialog = useDisclosure();
  const {pathname} = useLocation();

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

  // Course staff only work on the group's courses (settings, reports): other tabs are for the
  // group admin, so a staff member landing anywhere else is sent to the courses.
  const isStaffOnly = !group.is_admin;
  const coursesPath = paths.admin.groupCourses(group.id);
  if (isStaffOnly && !matchPath({path: coursesPath, end: false}, pathname)) {
    return <Navigate to={coursesPath} replace />;
  }

  return (
    <PageFrame width="wide" gap={6}>
      <Breadcrumbs label={copy.group.breadcrumbLabel}>
        <BreadcrumbItem href={paths.admin.groups}>{copy.groups.pageTitle}</BreadcrumbItem>
        <BreadcrumbItem isCurrent>{group.name}</BreadcrumbItem>
      </Breadcrumbs>
      <GroupHeader group={group} onEdit={group.is_admin ? editDialog.open : undefined} />
      <GroupTabs groupId={group.id} rights={groupRights(group)} />
      <Outlet context={{group} satisfies GroupOutletContext} />
      <GroupEditDialog
        group={group}
        isOpen={editDialog.isOpen}
        onOpenChange={editDialog.setIsOpen}
      />
    </PageFrame>
  );
}
