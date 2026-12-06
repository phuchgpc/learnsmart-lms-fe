import type {ReactNode} from 'react';
import {Link} from '@astryxdesign/core/Link';
import {proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {formatDate, formatDateTime} from '@/lib/format/date';
import {ProgressMeter, StatusBadge} from '@/shared/components';
import {learnerContact} from '@/shared/utils/learnerContact';
import type {CourseLearner} from '../model/types';

export interface CourseLearnersTableProps {
  rows: CourseLearner[];
  /** The learner's progress page in this group. */
  learnerHref: (learnerId: string) => string;
  emptyState: ReactNode;
}

type Row = CourseLearner & {id: string};

const copy = content.reports.courseReport.learners;

/** One course's learners: status, lessons done, last activity, certificate. */
export function CourseLearnersTable({rows, learnerHref, emptyState}: CourseLearnersTableProps) {
  const data: Row[] = rows.map(row => ({...row, id: row.learner.id}));
  const columns: TableColumn<Row>[] = [
    {
      key: 'learner',
      header: copy.columns.learner,
      width: proportional(3, {minWidth: 240}),
      renderCell: row => (
        <VStack gap={0.5}>
          <Link href={learnerHref(row.learner.id)} weight="medium" color="primary" hasUnderline>
            {row.learner.full_name}
          </Link>
          <Text type="supporting" color="secondary">
            {learnerContact(row.learner)}
          </Text>
        </VStack>
      ),
    },
    {
      key: 'status',
      header: copy.columns.status,
      width: proportional(1, {minWidth: 140}),
      renderCell: row => <StatusBadge status={row.status} />,
    },
    {
      key: 'progress',
      header: copy.columns.progress,
      width: proportional(2, {minWidth: 180}),
      renderCell: row => (
        <ProgressMeter
          label={copy.progressLabel(row.learner.full_name)}
          value={row.percent}
          formatValue={() => copy.lessonsDone(row.completed_lessons, row.total_lessons)}
        />
      ),
    },
    {
      key: 'last_activity',
      header: copy.columns.lastActivity,
      width: proportional(1, {minWidth: 150}),
      renderCell: row =>
        row.last_activity_at ? (
          <Text>{formatDateTime(row.last_activity_at)}</Text>
        ) : (
          <Text color="secondary">{copy.noActivity}</Text>
        ),
    },
    {
      key: 'certificate',
      header: copy.columns.certificate,
      width: proportional(1, {minWidth: 120}),
      renderCell: row =>
        row.certificate ? (
          <Text>{formatDate(row.certificate.issued_at)}</Text>
        ) : (
          <Text color="secondary">{copy.noCertificate}</Text>
        ),
    },
  ];

  return <Table data={data} columns={columns} idKey="id" hasHover emptyState={emptyState} />;
}
