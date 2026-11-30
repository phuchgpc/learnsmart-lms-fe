import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/VStack';
import {ShieldCheck, UserPlus} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AppIcon, ErrorState, LoadingState, Page} from '@/shared/components';
import {ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useListParams} from '@/shared/hooks/useListParams';
import {useStaffList} from '../api/queries';
import {AddStaffDialog} from '../components/AddStaffDialog';
import {StaffTable} from '../components/StaffTable';
import {
  ALL,
  MODULE_FILTER_OPTIONS,
  STAFF_STATUSES,
  STATUS_FILTER_OPTIONS,
} from '../config/staffStatus';
import {useStaffActions} from '../hooks/useStaffActions';
import {STAFF_MODULES, type StaffModule, type StaffStatus} from '../model/types';

const FILTERS = ['q', 'status', 'module'] as const;
const copy = content.staff;

function pick<T extends string>(allowed: readonly T[], value: string | undefined): T | undefined {
  return (allowed as readonly string[]).includes(value ?? '') ? (value as T) : undefined;
}

/** Master admin: staff accounts and what each may manage (item 19, SAD 5.7). */
export default function StaffPage() {
  const list = useListParams(FILTERS);
  const status = pick<StaffStatus>(STAFF_STATUSES, list.filters.status);
  const module = pick<StaffModule>(STAFF_MODULES, list.filters.module);
  const staff = useStaffList({
    search: list.filters.q,
    status,
    module,
    page: list.page,
    pageSize: list.pageSize,
  });
  const addDialog = useDisclosure();
  const actions = useStaffActions();
  const setSelect = (key: 'status' | 'module') => (value: string | null) =>
    list.setFilter(key, value === ALL ? undefined : (value ?? undefined));

  return (
    <Page
      title={copy.pageTitle}
      description={copy.description}
      actions={
        <Button
          variant="primary"
          label={copy.actions.add}
          icon={<AppIcon icon={UserPlus} />}
          onClick={addDialog.open}
        />
      }
    >
      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
        <Selector
          label={copy.moduleLabel}
          isLabelHidden
          options={MODULE_FILTER_OPTIONS}
          value={module ?? ALL}
          onChange={setSelect('module')}
          width={200}
        />
        <Selector
          label={copy.statusLabel}
          isLabelHidden
          options={STATUS_FILTER_OPTIONS}
          value={status ?? ALL}
          onChange={setSelect('status')}
          width={200}
        />
      </HStack>

      {staff.isPending ? (
        <LoadingState />
      ) : staff.error ? (
        <ErrorState error={staff.error} onRetry={() => void staff.refetch()} />
      ) : (
        <VStack gap={4}>
          <StaffTable
            members={staff.data.results}
            memberHref={paths.admin.staffMember}
            onAction={actions.run}
            emptyState={
              <ListEmpty
                icon={ShieldCheck}
                isFiltered={Boolean(list.filters.q || status || module)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={staff.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}

      <AddStaffDialog isOpen={addDialog.isOpen} onOpenChange={addDialog.setIsOpen} />
      {actions.dialogs}
    </Page>
  );
}
