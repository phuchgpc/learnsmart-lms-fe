import type {ReactNode} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {ShieldCheck, UserCheck} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDate, formatDateTime} from '@/lib/format/date';
import {AppIcon} from '@/shared/components';
import {learnerContact} from '@/shared/utils/learnerContact';
import {availableActions, LEARNER_ACTIONS, type LearnerAction} from '../config/learnerActions';
import type {GroupLearner} from '../model/types';
import {LearnerStatusBadge} from './LearnerStatusBadge';

export interface LearnersTableProps {
  learners: GroupLearner[];
  /** Row actions (group admin only); without it the actions column is left out. */
  onAction?: (action: LearnerAction, learner: GroupLearner) => void;
  /** The learner's progress page; without it the name is plain text. */
  learnerHref?: (learnerId: string) => string;
  emptyState: ReactNode;
}

const copy = content.admin.learners;

/** Learners of a group: who (name, employee code, email), status, activity, per-row actions. */
export function LearnersTable({learners, onAction, learnerHref, emptyState}: LearnersTableProps) {
  const columns: TableColumn<GroupLearner>[] = [
    {
      key: 'learner',
      header: copy.columns.learner,
      width: proportional(2, {minWidth: 240}),
      renderCell: learner => (
        <VStack gap={0.5}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            {learnerHref ? (
              <Link href={learnerHref(learner.id)} weight="medium" color="primary" hasUnderline>
                {learner.full_name}
              </Link>
            ) : (
              <Text weight="medium">{learner.full_name}</Text>
            )}
            {learner.is_course_admin && (
              <Badge
                variant="brand"
                icon={<AppIcon icon={UserCheck} size="xsm" />}
                label={copy.courseAdminBadge}
              />
            )}
            {learner.is_group_admin && (
              <Badge
                variant="neutral"
                icon={<AppIcon icon={ShieldCheck} size="xsm" />}
                label={copy.groupAdmin}
              />
            )}
          </HStack>
          <Text type="supporting" color="secondary">
            {learnerContact(learner)}
          </Text>
        </VStack>
      ),
    },
    {
      key: 'status',
      header: copy.columns.status,
      width: proportional(1, {minWidth: 150}),
      renderCell: learner => <LearnerStatusBadge status={learner.status} />,
    },
    {
      key: 'last_login',
      header: copy.columns.lastLogin,
      width: proportional(1, {minWidth: 150}),
      renderCell: learner =>
        learner.last_login ? (
          <Text>{formatDateTime(learner.last_login)}</Text>
        ) : (
          <Text color="secondary">{copy.neverLoggedIn}</Text>
        ),
    },
    {
      key: 'joined_at',
      header: copy.columns.joinedAt,
      width: proportional(1, {minWidth: 120}),
      renderCell: learner => <Text>{formatDate(learner.joined_at)}</Text>,
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(64),
      align: 'end',
      renderCell: learner => {
        const actions = availableActions(learner);
        if (!onAction || actions.length === 0) return null;
        return (
          <MoreMenu
            label={copy.rowActions(learner.full_name)}
            alignment="end"
            items={actions.map(action => ({
              id: action,
              label: LEARNER_ACTIONS[action].label,
              icon: <AppIcon icon={LEARNER_ACTIONS[action].icon} />,
              variant: LEARNER_ACTIONS[action].isDestructive ? 'destructive' : undefined,
              onClick: () => onAction(action, learner),
            }))}
          />
        );
      },
    },
  ];

  return (
    <Table
      data={learners}
      columns={onAction ? columns : columns.filter(column => column.key !== 'actions')}
      idKey="id"
      hasHover
      rowCount={learners.length}
      emptyState={emptyState}
    />
  );
}
