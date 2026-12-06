import {useId} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {Award, Download} from 'lucide-react';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {ApiError, hasErrorCode} from '@/lib/api/errors';
import {formatDate} from '@/lib/format/date';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {AppIcon, ErrorState, LoadingState, SectionHeader} from '@/shared/components';
import {ListEmpty, TableFooter} from '@/shared/components/data';
import {useListParams} from '@/shared/hooks/useListParams';
import {useNotify} from '@/shared/hooks/useNotify';
import {useDownloadGroupCertificate, useGroupCertificates, useGroupCourses} from '../api/queries';
import {useCurrentGroup} from '../hooks/useCurrentGroup';
import type {GroupCertificate} from '../model/types';

const FILTERS = ['course'] as const;
const ALL = 'all';
const copy = content.admin.certificates;

type Row = GroupCertificate;

/** Certificates issued to the group's learners: filter by course, download the PDF. */
export default function GroupCertificatesPage() {
  const group = useCurrentGroup();
  usePageTitle(`${copy.pageTitle} · ${group.name}`);
  const headingId = useId();
  const notify = useNotify();

  const list = useListParams(FILTERS);
  const coursesQuery = useGroupCourses(group.id, {pageSize: MAX_PAGE_SIZE});
  const courses = coursesQuery.data?.results ?? [];
  const course = courses.some(c => c.id === list.filters.course) ? list.filters.course : undefined;

  const certificates = useGroupCertificates(group.id, {
    course,
    page: list.page,
    pageSize: list.pageSize,
  });
  const download = useDownloadGroupCertificate(group.id);

  const onDownload = (certificate: Row) =>
    download.mutate(
      {
        certificateId: certificate.id,
        filename: copy.filename(certificate.full_name, certificate.course_title),
      },
      {
        // 409 `certificate_not_ready`: the PDF is still being generated.
        onError: error =>
          notify.error(
            hasErrorCode(error, 'certificate_not_ready')
              ? new ApiError(409, {code: error.code, message: copy.notReady})
              : error,
          ),
      },
    );

  const columns: TableColumn<Row>[] = [
    {
      key: 'learner',
      header: copy.columns.learner,
      width: proportional(2, {minWidth: 220}),
      renderCell: row => (
        <VStack gap={0.5}>
          <Text weight="medium">{row.full_name}</Text>
          <Text type="supporting" color="secondary">
            {row.learner_email}
          </Text>
        </VStack>
      ),
    },
    {
      key: 'course',
      header: copy.columns.course,
      width: proportional(2, {minWidth: 220}),
      renderCell: row => <Text>{row.course_title}</Text>,
    },
    {
      key: 'completed_on',
      header: copy.columns.completedOn,
      width: proportional(1, {minWidth: 120}),
      renderCell: row => <Text>{formatDate(row.completed_on)}</Text>,
    },
    {
      key: 'status',
      header: copy.columns.status,
      width: proportional(1, {minWidth: 120}),
      renderCell: row => (
        <Badge
          variant={
            row.status === 'ready' ? 'success' : row.status === 'failed' ? 'error' : 'neutral'
          }
          label={copy.status[row.status]}
        />
      ),
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(140),
      align: 'end',
      renderCell: row => (
        <Button
          variant="ghost"
          size="sm"
          label={copy.download}
          aria-label={copy.downloadFor(row.full_name, row.course_title)}
          icon={<AppIcon icon={Download} />}
          isDisabled={row.status !== 'ready'}
          isLoading={download.isPending && download.variables?.certificateId === row.id}
          onClick={() => onDownload(row)}
        />
      ),
    },
  ];

  return (
    <VStack as="section" gap={5} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.pageTitle}
        description={copy.description}
        meta={certificates.data && copy.count(certificates.data.count)}
      />

      <HStack gap={3} wrap="wrap" vAlign="end">
        <Selector
          label={copy.courseFilterLabel}
          isLabelHidden
          options={[
            {value: ALL, label: copy.allCourses},
            ...courses.map(c => ({value: c.id, label: c.title})),
          ]}
          value={course ?? ALL}
          onChange={value =>
            list.setFilter('course', value === ALL ? undefined : (value ?? undefined))
          }
          width={280}
          isLoading={coursesQuery.isPending}
        />
      </HStack>

      {certificates.isPending ? (
        <LoadingState />
      ) : certificates.error ? (
        <ErrorState error={certificates.error} onRetry={() => void certificates.refetch()} />
      ) : (
        <VStack gap={4}>
          <Table
            data={certificates.data.results}
            columns={columns}
            idKey="id"
            hasHover
            emptyState={
              <ListEmpty
                icon={Award}
                isFiltered={Boolean(course)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={certificates.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}
    </VStack>
  );
}
