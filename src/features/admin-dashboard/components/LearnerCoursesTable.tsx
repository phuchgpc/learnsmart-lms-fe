import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {BookOpen} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDate, formatDateTime} from '@/lib/format/date';
import {CoverImage, ProgressMeter, StatusBadge} from '@/shared/components';
import type {LearnerCourse} from '../model/types';

export interface LearnerCoursesTableProps {
  courses: LearnerCourse[];
  reportHref: (courseId: string) => string;
}

const copy = content.reports.learnerProgress;
const columnsCopy = content.reports.courseReport.learners.columns;

/** One learner's courses (of one learning path): status, lessons done, activity, certificate. */
export function LearnerCoursesTable({courses, reportHref}: LearnerCoursesTableProps) {
  const columns: TableColumn<LearnerCourse>[] = [
    {
      key: 'course',
      header: copy.columns.course,
      width: proportional(3, {minWidth: 240}),
      renderCell: course => (
        <HStack gap={3} vAlign="center">
          <StackItem className="w-16 shrink-0">
            <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
          </StackItem>
          <Text weight="medium">{course.title}</Text>
        </HStack>
      ),
    },
    {
      key: 'status',
      header: columnsCopy.status,
      width: proportional(1, {minWidth: 140}),
      renderCell: course => <StatusBadge status={course.status} />,
    },
    {
      key: 'progress',
      header: columnsCopy.progress,
      width: proportional(2, {minWidth: 180}),
      renderCell: course => (
        <ProgressMeter
          label={copy.progressLabel(course.title)}
          value={course.percent}
          formatValue={() => copy.lessonsDone(course.completed_lessons, course.total_lessons)}
        />
      ),
    },
    {
      key: 'last_activity',
      header: columnsCopy.lastActivity,
      width: proportional(1, {minWidth: 150}),
      renderCell: course =>
        course.last_activity_at ? (
          <Text>{formatDateTime(course.last_activity_at)}</Text>
        ) : (
          <Text color="secondary">{content.reports.courseReport.learners.noActivity}</Text>
        ),
    },
    {
      key: 'certificate',
      header: columnsCopy.certificate,
      width: proportional(1, {minWidth: 120}),
      renderCell: course =>
        course.certificate ? (
          <Text>{formatDate(course.certificate.issued_at)}</Text>
        ) : (
          <Text color="secondary">{content.reports.courseReport.learners.noCertificate}</Text>
        ),
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
      width: pixel(168),
      align: 'end',
      renderCell: course => (
        <Button
          variant="ghost"
          size="sm"
          label={copy.openReport}
          aria-label={copy.openReportFor(course.title)}
          href={reportHref(course.id)}
        />
      ),
    },
  ];

  return <Table data={courses} columns={columns} idKey="id" hasHover />;
}
