import {Button} from '@astryxdesign/core/Button';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {ArrowRight, Award, BookOpen} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, CoverImage, ProgressMeter, StatusBadge} from '@/shared/components';
import type {CourseDetail} from '../model/types';
import {CourseSequentialBadge} from './CourseFlagBadges';

export interface CourseHeroProps {
  course: CourseDetail;
  /** Where the main button goes (next lesson to study); none when the course is empty. */
  startHref?: string;
  /** Shown once the course has a certificate (disabled while it is being generated). */
  onDownloadCertificate?: () => void;
  isDownloadingCertificate?: boolean;
}

/** Course header: status, title, description, progress (once started) and the one main action. */
export function CourseHero({
  course,
  startHref,
  onDownloadCertificate,
  isDownloadingCertificate,
}: CourseHeroProps) {
  const copy = content.learner.course;

  return (
    <Grid columns={{minWidth: 320, max: 2, repeat: 'fit'}} gap={8} align="center">
      <VStack gap={5}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <StatusBadge status={course.status} />
          {course.learning_mode === 'sequential' && <CourseSequentialBadge />}
        </HStack>
        <VStack gap={3}>
          <Heading level={1} type="display-1" weight="bold" textWrap="balance">
            {course.title}
          </Heading>
          <Text type="large" color="secondary" textWrap="pretty">
            {course.description}
          </Text>
        </VStack>
        {course.percent > 0 && (
          <ProgressMeter label={copy.progressLabel(course.title)} value={course.percent} />
        )}
        {(startHref || (course.certificate && onDownloadCertificate)) && (
          <HStack gap={3} wrap="wrap">
            {startHref && (
              <Button
                variant="primary"
                size="lg"
                href={startHref}
                label={copy.actions[course.status]}
                endContent={<AppIcon icon={ArrowRight} />}
                className="rounded-full"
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
                className="rounded-full"
              />
            )}
          </HStack>
        )}
      </VStack>
      <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
    </Grid>
  );
}
