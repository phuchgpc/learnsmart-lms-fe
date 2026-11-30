import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useNavigate, useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {hasErrorCode} from '@/lib/api/errors';
import {formatDate, formatDateTime} from '@/lib/format/date';
import {
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  Page,
  PageFrame,
} from '@/shared/components';
import {useStaffMember, useStaffScopeOptions} from '../api/queries';
import {StaffActionsMenu} from '../components/StaffActionsMenu';
import {StaffPermissionsSection} from '../components/StaffPermissionsSection';
import {StaffStatusBadge} from '../components/StaffStatusBadge';
import {useStaffActions} from '../hooks/useStaffActions';

const copy = content.staff;
const {meta} = content.reports;

/** One staff member: account status, actions, and the module rights form. */
export default function StaffMemberPage() {
  const {staffId = ''} = useParams();
  const navigate = useNavigate();
  const member = useStaffMember(staffId);
  const options = useStaffScopeOptions();
  const actions = useStaffActions({onRemoved: () => void navigate(paths.admin.staff)});
  usePageTitle(member.data?.full_name);

  if (member.isPending) return <LoadingState />;
  if (hasErrorCode(member.error, 'staff_not_found')) {
    return (
      <PageFrame width="readable">
        <NotFoundState
          title={copy.detail.notFound.title}
          description={copy.detail.notFound.description}
          backHref={paths.admin.staff}
          backLabel={copy.detail.back}
        />
      </PageFrame>
    );
  }
  if (member.error) {
    return (
      <PageFrame width="readable">
        <ErrorState error={member.error} headingLevel={1} onRetry={() => void member.refetch()} />
      </PageFrame>
    );
  }

  const staff = member.data;
  return (
    <Page
      width="readable"
      gap={8}
      eyebrow={
        <VStack gap={4}>
          <HStack>
            <BackLink href={paths.admin.staff} label={copy.detail.back} />
          </HStack>
          <Text type="supporting" color="secondary">
            {copy.detail.eyebrow}
          </Text>
        </VStack>
      }
      title={staff.full_name}
      description={staff.email}
      actions={<StaffActionsMenu member={staff} onAction={actions.run} />}
    >
      <HStack gap={3} vAlign="center" wrap="wrap">
        <StaffStatusBadge status={staff.status} />
        <Text type="supporting" color="secondary">
          {meta(
            copy.detail.addedAt(formatDate(staff.created_at)),
            staff.last_login
              ? copy.detail.lastLogin(formatDateTime(staff.last_login))
              : copy.neverLoggedIn,
          )}
        </Text>
      </HStack>

      <StaffPermissionsSection
        member={staff}
        options={options.data}
        isOptionsLoading={options.isPending}
        hasOptionsError={Boolean(options.error)}
      />

      {actions.dialogs}
    </Page>
  );
}
