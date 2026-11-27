import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {ArrowRight, BookOpen} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, CoverImage, ProgressMeter} from '@/shared/components';
import type {CourseSummary} from '../model/types';

export interface ResumeCardProps {
  course: CourseSummary;
  href: string;
}

/** The one course to pick up next — the main call to action of the dashboard. */
export function ResumeCard({course, href}: ResumeCardProps) {
  const isStarted = course.status === 'in_progress';
  const copy = content.learner;

  return (
    <Card padding={0} elevation="low" className="overflow-hidden">
      <Grid columns={{minWidth: 280, max: 2, repeat: 'fit'}} gap={0} align="stretch">
        <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} isRounded={false} />
        <VStack gap={4} padding={6} vAlign="center">
          <Text type="label" weight="bold" className="text-ls-orange-strong">
            {isStarted ? copy.dashboard.resume.eyebrow : copy.dashboard.resume.startEyebrow}
          </Text>
          <VStack gap={2}>
            <Heading level={2} type="display-3" weight="bold" textWrap="balance">
              {course.title}
            </Heading>
            <Text color="secondary" maxLines={2}>
              {course.description}
            </Text>
          </VStack>
          <ProgressMeter label={copy.course.progressLabel(course.title)} value={course.percent} />
          <Button
            variant="primary"
            size="lg"
            href={href}
            label={copy.course.actions[course.status]}
            endContent={<AppIcon icon={ArrowRight} />}
          />
        </VStack>
      </Grid>
    </Card>
  );
}
