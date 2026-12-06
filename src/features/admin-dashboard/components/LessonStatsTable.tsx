import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {LESSON_KINDS} from '@/features/learner/config/lessonKinds';
import {AppIcon, ProgressMeter} from '@/shared/components';
import type {LessonStats} from '../model/types';

export interface LessonStatsTableProps {
  lessons: LessonStats[];
  /** Learners in the report: the scale of every meter. */
  learners: number;
  /** Survey lessons link to their results (group admins only: staff see no link). */
  surveyHref?: (lessonId: string) => string;
}

const copy = content.reports.courseReport.lessons;
const {fraction, meta} = content.reports;

/** Lessons in course order with how many learners completed each (where learners stop). */
export function LessonStatsTable({lessons, learners, surveyHref}: LessonStatsTableProps) {
  const columns: TableColumn<LessonStats>[] = [
    {
      key: 'lesson',
      header: copy.columns.lesson,
      width: proportional(3, {minWidth: 260}),
      renderCell: lesson => {
        const kind = LESSON_KINDS[lesson.kind];
        return (
          <HStack gap={3} vAlign="center">
            <AppIcon icon={kind.icon} size="sm" color="secondary" />
            <VStack gap={0.5}>
              <Text weight="medium">{lesson.title}</Text>
              <Text type="supporting" color="secondary">
                {meta(lesson.module_title, kind.label)}
              </Text>
            </VStack>
          </HStack>
        );
      },
    },
    {
      key: 'completed',
      header: copy.columns.completed,
      width: proportional(2, {minWidth: 200}),
      renderCell: lesson => (
        <ProgressMeter
          label={copy.meterLabel(lesson.title)}
          value={lesson.completed}
          max={Math.max(learners, 1)}
          formatValue={() => fraction(lesson.completed, learners)}
        />
      ),
    },
    {
      key: 'in_progress',
      header: copy.columns.inProgress,
      width: pixel(112),
      align: 'end',
      renderCell: lesson => <Text hasTabularNumbers>{lesson.in_progress}</Text>,
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(184),
      align: 'end',
      renderCell: lesson =>
        lesson.responses === null || !surveyHref ? null : (
          <Button
            variant="ghost"
            size="sm"
            label={copy.openSurvey(lesson.responses)}
            aria-label={copy.openSurveyFor(lesson.title)}
            href={surveyHref(lesson.id)}
          />
        ),
    },
  ];

  return <Table data={lessons} columns={columns} idKey="id" hasHover />;
}
