import type {ReactNode} from 'react';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {StackItem} from '@astryxdesign/core/Stack';
import {proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {BookOpen} from 'lucide-react';
import {content} from '@/content/vi';
import {CourseStatusBadge} from '@/features/admin-catalog/components/CourseStatusBadge';
import {formatDate} from '@/lib/format/date';
import {CoverImage} from '@/shared/components';
import type {CertificateTemplateSummary} from '../model/types';
import {TemplateKindBadge} from './TemplateKindBadge';

export interface TemplateTableProps {
  rows: CertificateTemplateSummary[];
  templateHref: (courseId: string) => string;
  emptyState: ReactNode;
}

const copy = content.certificates;

/** Every course with the template its certificates use; the title opens the template. */
export function TemplateTable({rows, templateHref, emptyState}: TemplateTableProps) {
  const columns: TableColumn<CertificateTemplateSummary>[] = [
    {
      key: 'course',
      header: copy.columns.course,
      width: proportional(3, {minWidth: 300}),
      renderCell: row => (
        <HStack gap={3} vAlign="center">
          <StackItem className="w-20 shrink-0">
            <CoverImage src={row.thumbnail_url} fallbackIcon={BookOpen} />
          </StackItem>
          <Link href={templateHref(row.course_id)} weight="medium" color="primary" hasUnderline>
            {row.course_title}
          </Link>
        </HStack>
      ),
    },
    {
      key: 'course_status',
      header: copy.columns.status,
      width: proportional(1, {minWidth: 160}),
      renderCell: row => <CourseStatusBadge status={row.course_status} />,
    },
    {
      key: 'is_default',
      header: copy.columns.template,
      width: proportional(1, {minWidth: 160}),
      renderCell: row => <TemplateKindBadge isDefault={row.is_default} />,
    },
    {
      key: 'issued_count',
      header: copy.columns.issued,
      width: proportional(1, {minWidth: 140}),
      renderCell: row => (
        <Text color={row.issued_count ? 'primary' : 'secondary'}>
          {copy.issuedCount(row.issued_count)}
        </Text>
      ),
    },
    {
      key: 'updated_at',
      header: copy.columns.updatedAt,
      width: proportional(1, {minWidth: 120}),
      renderCell: row =>
        row.updated_at ? (
          <Text>{formatDate(row.updated_at)}</Text>
        ) : (
          <Text color="secondary">{copy.neverUpdated}</Text>
        ),
    },
  ];

  return (
    <Table
      data={rows}
      columns={columns}
      idKey="course_id"
      hasHover
      rowCount={rows.length}
      emptyState={emptyState}
    />
  );
}
