import type {ReactNode} from 'react';
import {Layout, LayoutContent, LayoutPanel} from '@astryxdesign/core/Layout';
import {content} from '@/content/vi';

export interface LearningLayoutProps {
  /** Course table of contents (sections → lessons). */
  toc: ReactNode;
  /** Lesson viewer: video / SCORM / survey. */
  children: ReactNode;
}

/**
 * Lesson page frame: table of contents on the start side, viewer in the content area.
 * Used by the lesson page (the TOC is page data), inside LearnerLayout.
 * TODO(design): mobile TOC drawer once the lesson page design is provided.
 */
export function LearningLayout({toc, children}: LearningLayoutProps) {
  const copy = content.learner.lesson;
  return (
    <Layout
      height="fill"
      start={
        <LayoutPanel width={320} hasDivider label={copy.tocLabel}>
          {toc}
        </LayoutPanel>
      }
      content={<LayoutContent label={copy.contentLabel}>{children}</LayoutContent>}
    />
  );
}
