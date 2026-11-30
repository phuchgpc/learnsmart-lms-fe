import type {ReactNode} from 'react';
import {Link} from '@astryxdesign/core/Link';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {formatDateTime} from '@/lib/format/date';
import type {StaffAction} from '../config/staffActions';
import type {StaffMember} from '../model/types';
import {StaffActionsMenu} from './StaffActionsMenu';
import {StaffPermissionsSummary} from './StaffPermissionsSummary';
import {StaffStatusBadge} from './StaffStatusBadge';

export interface StaffTableProps {
  members: StaffMember[];
  memberHref: (userId: string) => string;
  onAction: (action: StaffAction, member: StaffMember) => void;
  emptyState: ReactNode;
}

const copy = content.staff;

/** Staff list: who, what they may manage, account status, activity, actions. */
export function StaffTable({members, memberHref, onAction, emptyState}: StaffTableProps) {
  const columns: TableColumn<StaffMember>[] = [
    {
      key: 'staff',
      header: copy.columns.staff,
      width: proportional(2, {minWidth: 220}),
      renderCell: member => (
        <VStack gap={0.5}>
          <Link href={memberHref(member.id)} weight="medium" color="primary" hasUnderline>
            {member.full_name}
          </Link>
          <Text type="supporting" color="secondary">
            {member.email}
          </Text>
        </VStack>
      ),
    },
    {
      key: 'permissions',
      header: copy.columns.permissions,
      width: proportional(3, {minWidth: 280}),
      renderCell: member => <StaffPermissionsSummary member={member} />,
    },
    {
      key: 'status',
      header: copy.columns.status,
      width: proportional(1, {minWidth: 150}),
      renderCell: member => <StaffStatusBadge status={member.status} />,
    },
    {
      key: 'last_login',
      header: copy.columns.lastLogin,
      width: proportional(1, {minWidth: 150}),
      renderCell: member =>
        member.last_login ? (
          <Text>{formatDateTime(member.last_login)}</Text>
        ) : (
          <Text color="secondary">{copy.neverLoggedIn}</Text>
        ),
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(64),
      align: 'end',
      renderCell: member => (
        <StaffActionsMenu member={member} onAction={onAction} editHref={memberHref(member.id)} />
      ),
    },
  ];

  return (
    <Table
      data={members}
      columns={columns}
      idKey="id"
      hasHover
      rowCount={members.length}
      emptyState={emptyState}
    />
  );
}
