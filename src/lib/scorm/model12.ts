import {
  anyString,
  decimal,
  integer,
  matching,
  maxLength,
  oneOf,
  vocabulary,
  type DataModelSpec,
  type ElementSpec,
} from './dataModel';
import {parseTimespan12} from './time';

/** SCORM 1.2 run-time data model (CMI), as used by single-SCO packages (Storyline 360…). */

const STATUS = ['passed', 'completed', 'failed', 'incomplete', 'browsed'] as const;
const score = decimal({min: 0, max: 100, isBlankAllowed: true});
const timespan = (value: string) => (parseTimespan12(value) === null ? 'type' : null);
/** CMITime: HH:MM:SS(.SS). */
const time = matching(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,2})?$/);

/**
 * Suspend data: the spec allows 4096 characters; Storyline and most LMSs go beyond that, so
 * accept up to the SCORM 2004 limit.
 */
const SUSPEND_DATA_LIMIT = 64_000;

const element = (path: string, access: ElementSpec['access'], validate?: ElementSpec['validate']) =>
  ({path, access, validate}) satisfies ElementSpec;

export const scorm12Spec: DataModelSpec = {
  isIdFirst: false,
  arrays: [
    'cmi.objectives',
    'cmi.interactions',
    'cmi.interactions.n.objectives',
    'cmi.interactions.n.correct_responses',
  ],
  children: {
    'cmi.core':
      'student_id,student_name,lesson_location,credit,lesson_status,entry,score,total_time,lesson_mode,exit,session_time',
    'cmi.core.score': 'raw,min,max',
    'cmi.objectives': 'id,score,status',
    'cmi.objectives.n.score': 'raw,min,max',
    'cmi.student_data': 'mastery_score,max_time_allowed,time_limit_action',
    'cmi.student_preference': 'audio,language,speed,text',
    'cmi.interactions':
      'id,objectives,time,type,correct_responses,weighting,student_response,result,latency',
  },
  elements: [
    element('cmi.core.student_id', 'ro'),
    element('cmi.core.student_name', 'ro'),
    element('cmi.core.lesson_location', 'rw', maxLength(255)),
    element('cmi.core.credit', 'ro'),
    element('cmi.core.lesson_status', 'rw', vocabulary(...STATUS)),
    element('cmi.core.entry', 'ro'),
    element('cmi.core.score.raw', 'rw', score),
    element('cmi.core.score.min', 'rw', score),
    element('cmi.core.score.max', 'rw', score),
    element('cmi.core.total_time', 'ro'),
    element('cmi.core.lesson_mode', 'ro'),
    element('cmi.core.exit', 'wo', vocabulary('time-out', 'suspend', 'logout', '')),
    element('cmi.core.session_time', 'wo', timespan),
    element('cmi.suspend_data', 'rw', maxLength(SUSPEND_DATA_LIMIT)),
    element('cmi.launch_data', 'ro'),
    element('cmi.comments', 'rw', maxLength(4096)),
    element('cmi.comments_from_lms', 'ro'),

    element('cmi.objectives.n.id', 'rw', maxLength(255)),
    element('cmi.objectives.n.score.raw', 'rw', score),
    element('cmi.objectives.n.score.min', 'rw', score),
    element('cmi.objectives.n.score.max', 'rw', score),
    element('cmi.objectives.n.status', 'rw', vocabulary(...STATUS, 'not attempted')),

    element('cmi.student_data.mastery_score', 'ro'),
    element('cmi.student_data.max_time_allowed', 'ro'),
    element('cmi.student_data.time_limit_action', 'ro'),

    element('cmi.student_preference.audio', 'rw', integer(-1, 100)),
    element('cmi.student_preference.language', 'rw', maxLength(255)),
    element('cmi.student_preference.speed', 'rw', integer(-100, 100)),
    element('cmi.student_preference.text', 'rw', integer(-1, 1)),

    element('cmi.interactions.n.id', 'wo', maxLength(255)),
    element('cmi.interactions.n.objectives.n.id', 'wo', maxLength(255)),
    element('cmi.interactions.n.time', 'wo', time),
    element(
      'cmi.interactions.n.type',
      'wo',
      vocabulary(
        'true-false',
        'choice',
        'fill-in',
        'matching',
        'performance',
        'sequencing',
        'likert',
        'numeric',
      ),
    ),
    element('cmi.interactions.n.correct_responses.n.pattern', 'wo', maxLength(4096)),
    element('cmi.interactions.n.weighting', 'wo', decimal()),
    element('cmi.interactions.n.student_response', 'wo', anyString),
    element(
      'cmi.interactions.n.result',
      'wo',
      oneOf(vocabulary('correct', 'wrong', 'unanticipated', 'neutral'), decimal()),
    ),
    element('cmi.interactions.n.latency', 'wo', timespan),
  ],
};

export interface Scorm12Learner {
  id: string;
  name: string;
}

/** Values the LMS provides when the SCO starts. `saved` = writable values from earlier sessions. */
export function scorm12Defaults({
  learner,
  saved,
  entry,
  totalTime,
  masteryScore,
}: {
  learner: Scorm12Learner;
  saved: Record<string, string>;
  entry: 'ab-initio' | 'resume' | '';
  totalTime: string;
  masteryScore?: string;
}): Record<string, string> {
  // Per-session values never carry over.
  const carried = Object.fromEntries(
    Object.entries(saved).filter(
      ([key]) => key !== 'cmi.core.exit' && key !== 'cmi.core.session_time',
    ),
  );
  return {
    'cmi.core.student_id': learner.id,
    'cmi.core.student_name': learner.name,
    'cmi.core.credit': 'credit',
    'cmi.core.lesson_mode': 'normal',
    'cmi.core.lesson_status': 'not attempted',
    'cmi.core.entry': entry,
    'cmi.core.total_time': totalTime,
    'cmi.student_data.mastery_score': masteryScore ?? '',
    'cmi.launch_data': '',
    'cmi.comments_from_lms': '',
    ...carried,
  };
}
