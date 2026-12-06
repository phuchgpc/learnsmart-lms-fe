import {Center} from '@astryxdesign/core/Center';
import {Grid} from '@astryxdesign/core/Grid';
import {cn} from '@/lib/cn';
import type {ProgressSummary} from '../model/progress';
import type {CourseSummary} from '../model/types';
import {LearningStatsCard} from './LearningStatsCard';
import {ResumeCard} from './ResumeCard';

export interface ResumeBentoProps {
  /** The course to pick up next; without one the stats card takes the whole row. */
  resume?: CourseSummary;
  resumeHref?: string;
  summary: ProgressSummary;
}

/**
 * Dashboard bento: the course to resume (3/5 of the row) beside the overall stats (2/5); stacked
 * on small screens. They sit on a stage that runs out over the page's side padding: gray, fading
 * to light orange toward the top right. Its background (a picture or an animation) is meant to
 * go on the stage itself, behind the cards.
 */
export function ResumeBento({resume, resumeHref, summary}: ResumeBentoProps) {
  return (
    <Center className="relative overflow-hidden lg:rounded-xl">
      <Grid columns={1} gap={4} className="w-full max-w-6xl lg:grid-cols-5">
        {resume && resumeHref && (
          <ResumeCard course={resume} href={resumeHref} className="lg:col-span-3" />
        )}
        <LearningStatsCard
          summary={summary}
          className={cn(resume && resumeHref ? 'lg:col-span-2' : 'lg:col-span-5')}
        />
      </Grid>
    </Center>
  );
}
