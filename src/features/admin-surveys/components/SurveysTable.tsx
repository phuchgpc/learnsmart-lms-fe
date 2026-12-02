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
import type {SurveyListItem} from '../model/types';

export interface SurveysTableProps {
  groupId: string;
  rows: SurveyListItem[];
  emptyState: ReactNode;
}

const copy = content.surveys;
const {fraction, meta} = content.reports;

/** Surveys of the group's courses with how many members answered; opens the results. */
export function SurveysTable({groupId, rows, emptyState}: SurveysTableProps) {
  const columns: TableColumn<SurveyListItem>[] = [
    {
      key: 'survey',
      header: copy.columns.survey,
      width: proportional(3, {minWidth: 260}),
      renderCell: row => (
        <HStack gap={3} vAlign="center">
          <AppIcon icon={ClipboardList} size="sm" color="secondary" />
          <VStack gap={0.5}>
            <Text weight="medium">{row.title}</Text>
            <Text type="supporting" color="secondary">
              {meta(row.course.title, row.module.title)}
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
          label={copy.responsesLabel(row.title)}
          value={row.respondents}
          max={Math.max(row.members, 1)}
          formatValue={() => fraction(row.respondents, row.members)}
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
          aria-label={copy.openFor(row.title)}
          href={paths.admin.groupSurvey(groupId, row.id)}
        />
      ),
    },
  ];

  return <Table data={rows} columns={columns} idKey="id" hasHover emptyState={emptyState} />;
}
