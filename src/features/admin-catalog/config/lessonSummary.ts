import {content} from '@/content/vi';
import {formatDuration} from '@/lib/format/number';
import type {CatalogLesson} from '../model/types';

const copy = content.catalog.lesson.summary;

/** One line under a lesson's title: its kind and what it holds. */
export function lessonSummary(lesson: CatalogLesson): string {
  switch (lesson.kind) {
    case 'video': {
      const video = lesson.video;
      if (!video) return copy.video(copy.noFile);
      return video.duration_seconds
        ? copy.videoDuration(video.original_name, formatDuration(video.duration_seconds))
        : copy.video(video.original_name);
    }
    case 'scorm': {
      const pkg = lesson.scorm_package;
      if (!pkg) return copy.scorm(copy.noFile);
      return pkg.version
        ? copy.scormVersion(pkg.original_name, pkg.version)
        : copy.scorm(pkg.original_name);
    }
    case 'survey': {
      const questions = lesson.survey?.questions.length ?? 0;
      const responses = lesson.survey?.response_count ?? 0;
      return responses ? copy.surveyAnswered(questions, responses) : copy.survey(questions);
    }
  }
}
