import type {ReactNode} from 'react';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Link} from '@astryxdesign/core/Link';
import {proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Download} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDateTime} from '@/lib/format/date';
import {AppIcon, ProgressMeter, StatusBadge} from '@/shared/components';
import {learnerContact} from '@/shared/utils/learnerContact';
import type {CourseLearner} from '../model/types';

export interface CourseLearnersTableProps {
  rows: CourseLearner[];
  /** The learner's progress page in this group; without it the name is plain text. */
  learnerHref?: (learnerId: string) => string;
  /** Downloads the learner's certificate (group admins only). */
  onDownloadCertificate?: (certificate: {id: string}, learnerName: string) => void;
  /** The certificate being downloaded. */
  downloadingId?: string;
  emptyState: ReactNode;
}

type Row = CourseLearner & {id: string};

const copy = content.reports.courseReport.learners;

/** One course's learners: status, lessons done, last activity, certificate. */
export function CourseLearnersTable({
  rows,
  learnerHref,
  onDownloadCertificate,
  downloadingId,
  emptyState,
}: CourseLearnersTableProps) {
  const data: Row[] = rows.map(row => ({...row, id: row.learner.id}));
  const columns: TableColumn<Row>[] = [
    {
      key: 'learner',
      header: copy.columns.learner,
      width: proportional(3, {minWidth: 240}),
      renderCell: row => (
        <VStack gap={0.5}>
          {learnerHref ? (
            <Link href={learnerHref(row.learner.id)} weight="medium" color="primary" hasUnderline>
              {row.learner.full_name}
            </Link>
          ) : (
            <Text weight="medium">{row.learner.full_name}</Text>
          )}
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
      renderCell: row => {
        const {certificate} = row;
        if (!certificate) return <Text color="secondary">{copy.noCertificate}</Text>;
        return (
          <HStack gap={2} vAlign="center">
            <Text>{copy.issued}</Text>
            {onDownloadCertificate && (
              <IconButton
                variant="ghost"
                size="sm"
                label={copy.downloadCertificate(row.learner.full_name)}
                tooltip={copy.downloadCertificate(row.learner.full_name)}
                icon={<AppIcon icon={Download} />}
                isLoading={downloadingId === certificate.id}
                onClick={() => onDownloadCertificate(certificate, row.learner.full_name)}
              />
            )}
          </HStack>
        );
      },
    },
  ];

  return <Table data={data} columns={columns} idKey="id" hasHover emptyState={emptyState} />;
}
