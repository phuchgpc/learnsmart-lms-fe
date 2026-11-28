import {
  anyString,
  decimal,
  matching,
  maxLength,
  oneOf,
  vocabulary,
  type DataModelSpec,
  type ElementSpec,
} from './dataModel';
import {parseDuration2004} from './time';

/** SCORM 2004 (3rd / 4th edition) run-time data model, single SCO (no sequencing). */

const COMPLETION = vocabulary('completed', 'incomplete', 'not attempted', 'unknown');
const SUCCESS = vocabulary('passed', 'failed', 'unknown');
const duration = (value: string) => (parseDuration2004(value) === null ? 'type' : null);
/** ISO 8601 date-time (loose: date, optional time and zone). */
const timestamp = matching(
  /^\d{4}(-\d{2}(-\d{2}(T\d{2}(:\d{2}(:\d{2}(\.\d{1,2})?)?)?(Z|[+-]\d{2}(:\d{2})?)?)?)?)?$/,
);
const scaled = decimal({min: -1, max: 1});
const measure = decimal({min: 0, max: 1});

const element = (path: string, access: ElementSpec['access'], validate?: ElementSpec['validate']) =>
  ({path, access, validate}) satisfies ElementSpec;

const comments = (root: string, access: ElementSpec['access']) => [
  element(`${root}.n.comment`, access, maxLength(4000)),
  element(`${root}.n.location`, access, maxLength(250)),
  element(`${root}.n.timestamp`, access, timestamp),
];

export const scorm2004Spec: DataModelSpec = {
  isIdFirst: true,
  arrays: [
    'cmi.comments_from_learner',
    'cmi.comments_from_lms',
    'cmi.interactions',
    'cmi.interactions.n.objectives',
    'cmi.interactions.n.correct_responses',
    'cmi.objectives',
  ],
  children: {
    'cmi.comments_from_learner': 'comment,location,timestamp',
    'cmi.comments_from_lms': 'comment,location,timestamp',
    'cmi.interactions':
      'id,type,objectives,timestamp,correct_responses,weighting,learner_response,result,latency,description',
    'cmi.interactions.n.objectives': 'id',
    'cmi.interactions.n.correct_responses': 'pattern',
    'cmi.learner_preference': 'audio_level,language,delivery_speed,audio_captioning',
    'cmi.objectives': 'id,score,success_status,completion_status,progress_measure,description',
    'cmi.objectives.n.score': 'scaled,raw,min,max',
    'cmi.score': 'scaled,raw,min,max',
  },
  elements: [
    element('cmi._version', 'ro'),
    ...comments('cmi.comments_from_learner', 'rw'),
    ...comments('cmi.comments_from_lms', 'ro'),
    element('cmi.completion_status', 'rw', COMPLETION),
    element('cmi.completion_threshold', 'ro'),
    element('cmi.credit', 'ro'),
    element('cmi.entry', 'ro'),
    element('cmi.exit', 'wo', vocabulary('time-out', 'suspend', 'logout', 'normal', '')),

    element('cmi.interactions.n.id', 'rw', maxLength(4000)),
    element(
      'cmi.interactions.n.type',
      'rw',
      vocabulary(
        'true-false',
        'choice',
        'fill-in',
        'long-fill-in',
        'likert',
        'matching',
        'performance',
        'sequencing',
        'numeric',
        'other',
      ),
    ),
    element('cmi.interactions.n.objectives.n.id', 'rw', maxLength(4000)),
    element('cmi.interactions.n.timestamp', 'rw', timestamp),
    element('cmi.interactions.n.correct_responses.n.pattern', 'rw', anyString),
    element('cmi.interactions.n.weighting', 'rw', decimal()),
    element('cmi.interactions.n.learner_response', 'rw', anyString),
    element(
      'cmi.interactions.n.result',
      'rw',
      oneOf(vocabulary('correct', 'incorrect', 'unanticipated', 'neutral'), decimal()),
    ),
    element('cmi.interactions.n.latency', 'rw', duration),
    element('cmi.interactions.n.description', 'rw', maxLength(250)),

    element('cmi.launch_data', 'ro'),
    element('cmi.learner_id', 'ro'),
    element('cmi.learner_name', 'ro'),
    element('cmi.learner_preference.audio_level', 'rw', decimal({min: 0})),
    element('cmi.learner_preference.language', 'rw', maxLength(250)),
    element('cmi.learner_preference.delivery_speed', 'rw', decimal({min: 0})),
    element('cmi.learner_preference.audio_captioning', 'rw', vocabulary('-1', '0', '1')),
    element('cmi.location', 'rw', maxLength(1000)),
    element('cmi.max_time_allowed', 'ro'),
    element('cmi.mode', 'ro'),

    element('cmi.objectives.n.id', 'rw', maxLength(4000)),
    element('cmi.objectives.n.score.scaled', 'rw', scaled),
    element('cmi.objectives.n.score.raw', 'rw', decimal()),
    element('cmi.objectives.n.score.min', 'rw', decimal()),
    element('cmi.objectives.n.score.max', 'rw', decimal()),
    element('cmi.objectives.n.success_status', 'rw', SUCCESS),
    element('cmi.objectives.n.completion_status', 'rw', COMPLETION),
    element('cmi.objectives.n.progress_measure', 'rw', measure),
    element('cmi.objectives.n.description', 'rw', maxLength(250)),

    element('cmi.progress_measure', 'rw', measure),
    element('cmi.scaled_passing_score', 'ro'),
    element('cmi.score.scaled', 'rw', scaled),
    element('cmi.score.raw', 'rw', decimal()),
    element('cmi.score.min', 'rw', decimal()),
    element('cmi.score.max', 'rw', decimal()),
    element('cmi.session_time', 'wo', duration),
    element('cmi.success_status', 'rw', SUCCESS),
    element('cmi.suspend_data', 'rw', maxLength(64_000)),
    element('cmi.time_limit_action', 'ro'),
    element('cmi.total_time', 'ro'),

    // Single SCO: navigation requests are stored and ignored; nothing is "valid".
    element('adl.nav.request', 'rw', anyString),
    element('adl.nav.request_valid.continue', 'ro'),
    element('adl.nav.request_valid.previous', 'ro'),
  ],
};

/** Values the LMS provides when the SCO starts. `saved` = writable values from earlier sessions. */
export function scorm2004Defaults({
  learner,
  saved,
  entry,
  totalTime,
  scaledPassingScore,
}: {
  learner: {id: string; name: string};
  saved: Record<string, string>;
  entry: 'ab-initio' | 'resume' | '';
  totalTime: string;
  scaledPassingScore?: string;
}): Record<string, string> {
  const carried = Object.fromEntries(
    Object.entries(saved).filter(
      ([key]) => key !== 'cmi.exit' && key !== 'cmi.session_time' && key !== 'adl.nav.request',
    ),
  );
  return {
    'cmi._version': '1.0',
    'cmi.learner_id': learner.id,
    'cmi.learner_name': learner.name,
    'cmi.credit': 'credit',
    'cmi.mode': 'normal',
    'cmi.entry': entry,
    'cmi.total_time': totalTime,
    'cmi.completion_status': 'unknown',
    'cmi.success_status': 'unknown',
    'cmi.launch_data': '',
    'cmi.learner_preference.audio_level': '1',
    'cmi.learner_preference.language': '',
    'cmi.learner_preference.delivery_speed': '1',
    'cmi.learner_preference.audio_captioning': '0',
    'adl.nav.request': '_none_',
    'adl.nav.request_valid.continue': 'false',
    'adl.nav.request_valid.previous': 'false',
    ...(scaledPassingScore ? {'cmi.scaled_passing_score': scaledPassingScore} : {}),
    ...carried,
  };
}
