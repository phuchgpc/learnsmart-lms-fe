import type {ReactNode} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {formatNumber, formatPercent} from '@/lib/format/number';
import {CoverImage, ProgressMeter} from '@/shared/components';
import type {CourseStats} from '../model/types';

export interface CourseStatsTableProps {
  rows: CourseStats[];
  /** Name the group under each course (several groups in scope). */
  hasGroupColumn: boolean;
  emptyState: ReactNode;
}

type Row = CourseStats & {key: string};

const copy = content.reports.dashboard.courses;
const {fraction} = content.reports;

/** Progress per course of each group: completion meter, status split, average, report link. */
export function CourseStatsTable({rows, hasGroupColumn, emptyState}: CourseStatsTableProps) {
  const data: Row[] = rows.map(row => ({...row, key: `${row.group.id}:${row.course.id}`}));
  const columns: TableColumn<Row>[] = [
    {
      key: 'course',
      header: copy.columns.course,
      width: proportional(3, {minWidth: 260}),
      renderCell: row => (
        <HStack gap={3} vAlign="center">
          <StackItem className="w-16 shrink-0">
            <CoverImage src={row.course.thumbnail_url} fallbackIcon={BookOpen} />
          </StackItem>
          <VStack gap={0.5}>
            <Text weight="medium">{row.course.title}</Text>
            {hasGroupColumn && (
              <Text type="supporting" color="secondary">
                {row.group.name}
              </Text>
            )}
          </VStack>
        </HStack>
      ),
    },
    {
      key: 'learners',
      header: copy.columns.learners,
      width: pixel(96),
      align: 'end',
      renderCell: row => <Text hasTabularNumbers>{formatNumber(row.progress.total)}</Text>,
    },
    {
      key: 'completion',
      header: copy.columns.completion,
      width: proportional(2, {minWidth: 180}),
      renderCell: row => (
        <ProgressMeter
          label={copy.completionLabel(row.course.title, row.group.name)}
          value={row.progress.completed}
          max={Math.max(row.progress.total, 1)}
          formatValue={() => fraction(row.progress.completed, row.progress.total)}
        />
      ),
    },
    {
      key: 'status',
      header: copy.columns.status,
      width: proportional(2, {minWidth: 170}),
      renderCell: row => (
        <Text type="supporting" color="secondary">
          {copy.statusSummary(row.progress.in_progress, row.progress.not_started)}
        </Text>
      ),
    },
    {
      key: 'average',
      header: copy.columns.average,
      width: pixel(104),
      align: 'end',
      renderCell: row => <Text hasTabularNumbers>{formatPercent(row.average_percent)}</Text>,
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(136),
      align: 'end',
      renderCell: row => (
        <Button
          variant="ghost"
          size="sm"
          label={copy.open}
          aria-label={copy.openFor(row.course.title, row.group.name)}
          href={paths.admin.groupCourseReport(row.group.id, row.course.id)}
        />
      ),
    },
  ];

  return <Table data={data} columns={columns} idKey="key" hasHover emptyState={emptyState} />;
}
