import {CircleAlert} from 'lucide-react';
import {content} from '@/content/vi';
import type {LessonDetail} from '../model/types';
import {PlayerLoading, PlayerMessage} from './LessonPlayer';
import {ScormLessonPlayer} from './ScormLessonPlayer';
import {VideoLessonPlayer} from './VideoLessonPlayer';

export interface LessonContentProps {
  lesson: LessonDetail | undefined;
  isPending: boolean;
  hasError: boolean;
  onRetry: () => void;
}

/** What goes in the player box (video / SCORM). Keyed by lesson so each one starts fresh. */
export function LessonContent({lesson, isPending, hasError, onRetry}: LessonContentProps) {
  const copy = content.learner.lesson.player;

  if (isPending) return <PlayerLoading />;
  if (hasError || !lesson) {
    return <PlayerMessage icon={CircleAlert} {...copy.loadError} onRetry={onRetry} />;
  }
  if (lesson.kind === 'video' && lesson.video) {
    return <VideoLessonPlayer key={lesson.id} lesson={{...lesson, video: lesson.video}} />;
  }
  if (lesson.kind === 'scorm') {
    return (
      <ScormLessonPlayer
        key={lesson.id}
        lessonId={lesson.id}
        groupId={lesson.group_id}
        title={lesson.title}
      />
    );
  }
  // Surveys are not played in the box (SurveyLessonContent); a mismatched lesson lands here.
  return <PlayerMessage icon={CircleAlert} {...copy.loadError} onRetry={onRetry} />;
}
