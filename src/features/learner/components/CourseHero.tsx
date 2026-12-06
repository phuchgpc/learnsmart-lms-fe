import {Button} from '@astryxdesign/core/Button';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {
  ArrowRight,
  Award,
  BookOpen,
  Layers,
  ListOrdered,
  Shuffle,
  type LucideIcon,
} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, CoverImage, ProgressMeter, StatusBadge} from '@/shared/components';
import {LESSON_KIND_ORDER, LESSON_KINDS} from '../config/lessonKinds';
import {countLessons} from '../model/progress';
import type {CourseDetail} from '../model/types';

export interface CourseHeroProps {
  course: CourseDetail;
  /** Where the main button goes (next lesson to study); none when the course is empty. */
  startHref?: string;
  /** Shown once the course has a certificate (disabled while it is being generated). */
  onDownloadCertificate?: () => void;
  isDownloadingCertificate?: boolean;
}

/** Course header: status, title, description, facts, progress and the one main action. */
export function CourseHero({
  course,
  startHref,
  onDownloadCertificate,
  isDownloadingCertificate,
}: CourseHeroProps) {
  const copy = content.learner.course;
  const counts = countLessons(course);
  const facts: {icon: LucideIcon; text: string}[] = [
    {icon: Layers, text: copy.modules(counts.modules)},
    {icon: BookOpen, text: copy.lessons(counts.lessons)},
    {
      icon: course.learning_mode === 'sequential' ? ListOrdered : Shuffle,
      text: copy.learningMode[course.learning_mode],
    },
    ...LESSON_KIND_ORDER.filter(kind => counts.byKind[kind] > 0).map(kind => ({
      icon: LESSON_KINDS[kind].icon,
      text: copy.kindCount(counts.byKind[kind], LESSON_KINDS[kind].label),
    })),
  ];

  return (
    <Grid columns={{minWidth: 320, max: 2, repeat: 'fit'}} gap={8} align="center">
      <VStack gap={5}>
        <StatusBadge status={course.status} />
        <VStack gap={3}>
          <Heading level={1} type="display-1" weight="bold" textWrap="balance">
            {course.title}
          </Heading>
          <Text type="large" color="secondary" textWrap="pretty">
            {course.description}
          </Text>
        </VStack>
        <HStack as="ul" gap={4} wrap="wrap">
          {facts.map(fact => (
            <HStack as="li" key={fact.text} gap={1.5} vAlign="center">
              <AppIcon icon={fact.icon} size="sm" color="secondary" />
              <Text color="secondary">{fact.text}</Text>
            </HStack>
          ))}
        </HStack>
        <ProgressMeter label={copy.progressLabel(course.title)} value={course.percent} />
        {(startHref || (course.certificate && onDownloadCertificate)) && (
          <HStack gap={3} wrap="wrap">
            {startHref && (
              <Button
                variant="primary"
                size="lg"
                href={startHref}
                label={copy.actions[course.status]}
                endContent={<AppIcon icon={ArrowRight} />}
              />
            )}
            {course.certificate && onDownloadCertificate && (
              <Button
                variant="secondary"
                size="lg"
                label={
                  course.certificate.status === 'pending'
                    ? copy.certificatePending
                    : course.certificate.status === 'failed'
                      ? copy.certificateFailed
                      : copy.downloadCertificate
                }
                icon={<AppIcon icon={Award} />}
                isDisabled={course.certificate.status !== 'ready'}
                isLoading={isDownloadingCertificate}
                onClick={onDownloadCertificate}
              />
            )}
          </HStack>
        )}
      </VStack>
      <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
    </Grid>
  );
}
