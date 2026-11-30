import type {ReactNode} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {ClipboardList} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AppIcon, ProgressMeter} from '@/shared/components';
import type {SurveyStats} from '../model/types';

export interface SurveyStatsTableProps {
  rows: SurveyStats[];
  hasGroupColumn: boolean;
  emptyState: ReactNode;
}

type Row = SurveyStats & {key: string};

const copy = content.reports.dashboard.surveys;
const {fraction, meta} = content.reports;

/** Survey lessons with how many learners answered; opens the results. */
export function SurveyStatsTable({rows, hasGroupColumn, emptyState}: SurveyStatsTableProps) {
  const data: Row[] = rows.map(row => ({...row, key: `${row.group.id}:${row.lesson.id}`}));
  const columns: TableColumn<Row>[] = [
    {
      key: 'survey',
      header: copy.columns.survey,
      width: proportional(3, {minWidth: 260}),
      renderCell: row => (
        <HStack gap={3} vAlign="center">
          <AppIcon icon={ClipboardList} size="sm" color="secondary" />
          <VStack gap={0.5}>
            <Text weight="medium">{row.lesson.title}</Text>
            <Text type="supporting" color="secondary">
              {hasGroupColumn ? meta(row.course.title, row.group.name) : row.course.title}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: 'responses',
      header: copy.columns.responses,
      width: proportional(2, {minWidth: 200}),
      renderCell: row => (
        <ProgressMeter
          label={copy.responsesLabel(row.lesson.title, row.group.name)}
          value={row.responses}
          max={Math.max(row.learners, 1)}
          formatValue={() => fraction(row.responses, row.learners)}
        />
      ),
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
          aria-label={copy.openFor(row.lesson.title, row.group.name)}
          href={paths.admin.groupSurvey(row.group.id, row.course.id, row.lesson.id)}
        />
      ),
    },
  ];

  return <Table data={data} columns={columns} idKey="key" hasHover emptyState={emptyState} />;
}
