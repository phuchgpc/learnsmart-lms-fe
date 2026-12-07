import {useId, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/VStack';
import {Upload, UserPlus, UsersRound} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {usePermissions} from '@/features/auth';
import {AppIcon, ErrorState, LoadingState, SectionHeader} from '@/shared/components';
import {ConfirmDialog, ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useListParams} from '@/shared/hooks/useListParams';
import {useNotify} from '@/shared/hooks/useNotify';
import {
  useBlockLearner,
  useLearners,
  useRemoveLearner,
  useResendInvitation,
  useSetLearnerStaff,
} from '../api/queries';
import {AddLearnerDialog} from '../components/AddLearnerDialog';
import {EditLearnerDialog} from '../components/EditLearnerDialog';
import {ImportLearnersDialog} from '../components/ImportLearnersDialog';
import {LearnersTable} from '../components/LearnersTable';
import type {LearnerAction} from '../config/learnerActions';
import {ALL, ORDERING_OPTIONS, STATUS_FILTER_OPTIONS} from '../config/learnerStatus';
import {
  EMPLOYEE_CODE_ORDERINGS,
  LEARNER_ORDERINGS,
  type GroupLearner,
  type LearnerOrdering,
  type LearnerStatus,
} from '../model/types';

const FILTERS = ['q', 'status', 'ordering'] as const;
const STATUSES: readonly string[] = ['active', 'pending', 'blocked'];
/** Sorting by employee code only where the backend has it. */
const ORDERINGS: readonly string[] = LEARNER_ORDERINGS.filter(
  ordering => features.employeeCode || !EMPLOYEE_CODE_ORDERINGS.includes(ordering),
);
const ORDERING_CHOICES = ORDERING_OPTIONS.filter(option => ORDERINGS.includes(option.value));

type Confirming = {kind: 'remove' | 'block'; learner: GroupLearner} | null;

/** C3–C7 — a group's learners: find, add, import, edit, block, invite again, remove. */
export default function GroupLearnersPage() {
  const group = useCurrentGroup();
  const {can} = usePermissions();
  const copy = content.admin.learners;
  usePageTitle(`${copy.pageTitle} · ${group.name}`);
  const headingId = useId();
  const notify = useNotify();

  const list = useListParams(FILTERS);
  const status = STATUSES.includes(list.filters.status ?? '')
    ? (list.filters.status as LearnerStatus)
    : undefined;
  const ordering = ORDERINGS.includes(list.filters.ordering ?? '')
    ? (list.filters.ordering as LearnerOrdering)
    : '-created_at';

  const learners = useLearners({
    group: group.id,
    search: list.filters.q,
    status,
    ordering,
    page: list.page,
    pageSize: list.pageSize,
  });

  const addDialog = useDisclosure();
  const importDialog = useDisclosure();
  const [editing, setEditing] = useState<GroupLearner | null>(null);
  const [confirming, setConfirming] = useState<Confirming>(null);

  const block = useBlockLearner(group.id);
  const remove = useRemoveLearner(group.id);
  const resend = useResendInvitation(group.id);
  const setStaff = useSetLearnerStaff(group.id);

  const handleAction = (action: LearnerAction, learner: GroupLearner) => {
    switch (action) {
      case 'edit':
        setEditing(learner);
        return;
      case 'remove':
      case 'block':
        setConfirming({kind: action, learner});
        return;
      case 'unblock':
        block.mutate(
          {userId: learner.id, isBlocked: false},
          {onSuccess: () => notify.success(copy.unblocked), onError: notify.error},
        );
        return;
      case 'makeStaff':
      case 'removeStaff': {
        const isStaff = action === 'makeStaff';
        setStaff.mutate(
          {userId: learner.id, isStaff},
          {
            onSuccess: () => notify.success(isStaff ? copy.staffOn : copy.staffOff),
            onError: notify.error,
          },
        );
        return;
      }
      case 'resend':
        resend.mutate(learner.id, {
          onSuccess: () => notify.success(copy.resent(learner.email)),
          onError: notify.error,
        });
        return;
    }
  };

  const confirm = async () => {
    if (!confirming) return;
    const {kind, learner} = confirming;
    try {
      if (kind === 'remove') {
        await remove.mutateAsync(learner.id);
        notify.success(copy.confirmRemove.success);
      } else {
        await block.mutateAsync({userId: learner.id, isBlocked: true});
        notify.success(copy.confirmBlock.success);
      }
    } catch (error) {
      notify.error(error);
    } finally {
      setConfirming(null);
    }
  };

  const isFull = group.seats_left <= 0;
  const confirmCopy = confirming?.kind === 'remove' ? copy.confirmRemove : copy.confirmBlock;

  return (
    <VStack as="section" gap={5} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.pageTitle}
        meta={copy.seatsMeta(group.seats_used, group.seat_limit)}
        action={
          <HStack gap={2} wrap="wrap">
            <Button
              variant="secondary"
              label={copy.actions.import}
              icon={<AppIcon icon={Upload} />}
              onClick={importDialog.open}
              isDisabled={isFull}
              tooltip={isFull ? copy.seatsFull : undefined}
            />
            <Button
              variant="primary"
              label={copy.actions.add}
              icon={<AppIcon icon={UserPlus} />}
              onClick={addDialog.open}
              isDisabled={isFull}
              tooltip={isFull ? copy.seatsFull : undefined}
            />
          </HStack>
        }
      />

      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.searchLabel}
          placeholder={
            features.employeeCode ? copy.searchPlaceholderWithCode : copy.searchPlaceholder
          }
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
        <Selector
          label={copy.statusLabel}
          isLabelHidden
          options={STATUS_FILTER_OPTIONS}
          value={status ?? ALL}
          onChange={value =>
            list.setFilter('status', value === ALL ? undefined : (value ?? undefined))
          }
          width={200}
        />
        <Selector
          label={copy.orderingLabel}
          isLabelHidden
          options={ORDERING_CHOICES}
          value={ordering}
          onChange={value =>
            list.setFilter('ordering', value === '-created_at' ? undefined : (value ?? undefined))
          }
          width={200}
        />
      </HStack>

      {learners.isPending ? (
        <LoadingState />
      ) : learners.error ? (
        <ErrorState error={learners.error} onRetry={() => void learners.refetch()} />
      ) : (
        <VStack gap={4}>
          <LearnersTable
            learners={learners.data.results}
            onAction={handleAction}
            learnerHref={
              can('dashboard.view') ? id => paths.admin.groupLearner(group.id, id) : undefined
            }
            emptyState={
              <ListEmpty
                icon={UsersRound}
                isFiltered={Boolean(list.filters.q || status)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={learners.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}

      <AddLearnerDialog
        groupId={group.id}
        isOpen={addDialog.isOpen}
        onOpenChange={addDialog.setIsOpen}
      />
      <ImportLearnersDialog
        groupId={group.id}
        isOpen={importDialog.isOpen}
        onOpenChange={importDialog.setIsOpen}
      />
      <EditLearnerDialog groupId={group.id} learner={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        isOpen={confirming !== null}
        onOpenChange={isOpen => !isOpen && setConfirming(null)}
        title={confirming ? confirmCopy.title(confirming.learner.full_name) : ''}
        description={confirmCopy.description}
        actionLabel={confirmCopy.action}
        onConfirm={confirm}
        isLoading={remove.isPending || block.isPending}
      />
    </VStack>
  );
}
