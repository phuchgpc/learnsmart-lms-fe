import {describe, expect, it, vi} from 'vitest';
import {scorm12Defaults} from './model12';
import {scorm2004Defaults} from './model2004';
import {ScormRuntime, type CommitPayload, type Scorm12Api, type Scorm2004Api} from './runtime';
import {lessonProgressFromCmi} from './status';
import {formatDuration2004, formatTimespan12, parseDuration2004, parseTimespan12} from './time';

const learner = {id: 'u-an', name: 'Nguyễn Văn An'};

function setup12(saved: Record<string, string> = {}) {
  const send = vi.fn((_payload: CommitPayload, _options: {keepalive: boolean}) =>
    Promise.resolve(),
  );
  let clock = 0;
  const runtime = new ScormRuntime({
    version: '1.2',
    initialValues: scorm12Defaults({learner, saved, entry: 'ab-initio', totalTime: '0000:00:00'}),
    send,
    now: () => clock,
  });
  const api = runtime.createApi() as Scorm12Api;
  return {runtime, api, send, tick: (ms: number) => (clock += ms)};
}

function setup2004(saved: Record<string, string> = {}) {
  const send = vi.fn((_payload: CommitPayload, _options: {keepalive: boolean}) =>
    Promise.resolve(),
  );
  const runtime = new ScormRuntime({
    version: '2004',
    initialValues: scorm2004Defaults({learner, saved, entry: 'resume', totalTime: 'PT0H0M0S'}),
    send,
  });
  return {runtime, api: runtime.createApi() as Scorm2004Api, send};
}

describe('SCORM 1.2 API', () => {
  it('requires LMSInitialize before data calls', () => {
    const {api} = setup12();
    expect(api.LMSGetValue('cmi.core.student_name')).toBe('');
    expect(api.LMSGetLastError()).toBe('301');
    expect(api.LMSInitialize('')).toBe('true');
    expect(api.LMSGetLastError()).toBe('0');
    expect(api.LMSInitialize('')).toBe('false');
    expect(api.LMSGetLastError()).toBe('101');
  });

  it('serves learner data and validates writes', () => {
    const {api} = setup12();
    api.LMSInitialize('');
    expect(api.LMSGetValue('cmi.core.student_name')).toBe('Nguyễn Văn An');
    expect(api.LMSGetValue('cmi.core.lesson_status')).toBe('not attempted');
    expect(api.LMSGetValue('cmi.core.lesson_location')).toBe('');
    expect(api.LMSGetLastError()).toBe('0');

    expect(api.LMSSetValue('cmi.core.lesson_status', 'incomplete')).toBe('true');
    expect(api.LMSSetValue('cmi.core.lesson_status', 'done')).toBe('false');
    expect(api.LMSGetLastError()).toBe('405');
    expect(api.LMSSetValue('cmi.core.score.raw', '120')).toBe('false');
    expect(api.LMSGetLastError()).toBe('405');
    expect(api.LMSSetValue('cmi.core.student_name', 'X')).toBe('false');
    expect(api.LMSGetLastError()).toBe('403');
    expect(api.LMSSetValue('cmi.core.exit', 'suspend')).toBe('true');
    expect(api.LMSGetValue('cmi.core.exit')).toBe('');
    expect(api.LMSGetLastError()).toBe('404');
    expect(api.LMSSetValue('cmi.core._children', 'x')).toBe('false');
    expect(api.LMSGetLastError()).toBe('402');
    expect(api.LMSGetValue('cmi.unknown')).toBe('');
    expect(api.LMSGetLastError()).toBe('401');
    expect(api.LMSGetErrorString('405')).toBe('Incorrect data type');
  });

  it('handles keywords and arrays', () => {
    const {api} = setup12();
    api.LMSInitialize('');
    expect(api.LMSGetValue('cmi.core.score._children')).toBe('raw,min,max');
    expect(api.LMSGetValue('cmi.core.student_name._children')).toBe('');
    expect(api.LMSGetLastError()).toBe('202');
    expect(api.LMSGetValue('cmi.interactions._count')).toBe('0');
    expect(api.LMSSetValue('cmi.interactions.1.id', 'q1')).toBe('false');
    expect(api.LMSGetLastError()).toBe('201');
    expect(api.LMSSetValue('cmi.interactions.0.id', 'q1')).toBe('true');
    expect(api.LMSSetValue('cmi.interactions.0.result', 'wrong')).toBe('true');
    expect(api.LMSSetValue('cmi.interactions.0.correct_responses.0.pattern', 'b')).toBe('true');
    expect(api.LMSGetValue('cmi.interactions._count')).toBe('1');
    expect(api.LMSGetValue('cmi.interactions.0.correct_responses._count')).toBe('1');
    expect(api.LMSGetValue('cmi.core.lesson_status._count')).toBe('');
    expect(api.LMSGetLastError()).toBe('203');
  });

  it('commits written data and finishes with a keepalive commit', async () => {
    const {api, send, tick} = setup12();
    api.LMSInitialize('');
    api.LMSSetValue('cmi.core.lesson_location', 'slide-3');
    api.LMSSetValue('cmi.suspend_data', 'x'.repeat(5000)); // beyond 4096: Storyline does this
    expect(api.LMSCommit('')).toBe('true');
    tick(42_000);
    expect(api.LMSFinish('')).toBe('true');
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));

    const [first, firstOptions] = send.mock.calls[0]!;
    expect(first.cmi['cmi.core.lesson_location']).toBe('slide-3');
    expect(first.cmi['cmi.core.student_name']).toBeUndefined(); // read-only: LMS-owned
    expect(first.is_final).toBe(false);
    expect(firstOptions.keepalive).toBe(false);
    const [last, lastOptions] = send.mock.calls[1]!;
    expect(last).toMatchObject({is_final: true, elapsed_seconds: 42});
    expect(lastOptions.keepalive).toBe(true);

    expect(api.LMSGetValue('cmi.core.lesson_location')).toBe('');
    expect(api.LMSGetLastError()).toBe('301');
  });

  it('retries a failed commit on the next autosave', async () => {
    const {runtime, api, send} = setup12();
    send.mockRejectedValueOnce(new Error('offline'));
    api.LMSInitialize('');
    api.LMSSetValue('cmi.core.lesson_location', '2');
    api.LMSCommit('');
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    runtime.autosave();
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    runtime.autosave(); // nothing new
    await Promise.resolve();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('restores saved data but not per-session values', () => {
    const {api} = setup12({
      'cmi.core.lesson_location': 'slide-5',
      'cmi.core.lesson_status': 'incomplete',
      'cmi.core.exit': 'suspend',
    });
    api.LMSInitialize('');
    expect(api.LMSGetValue('cmi.core.lesson_location')).toBe('slide-5');
    expect(api.LMSGetValue('cmi.core.lesson_status')).toBe('incomplete');
    expect(api.LMSSetValue('cmi.core.exit', '')).toBe('true');
  });
});

describe('SCORM 2004 API', () => {
  it('follows the 2004 lifecycle error codes', () => {
    const {api} = setup2004();
    expect(api.Terminate('')).toBe('false');
    expect(api.GetLastError()).toBe('112');
    expect(api.Initialize('x')).toBe('false');
    expect(api.GetLastError()).toBe('201');
    expect(api.Initialize('')).toBe('true');
    expect(api.Initialize('')).toBe('false');
    expect(api.GetLastError()).toBe('103');
    expect(api.Terminate('')).toBe('true');
    expect(api.GetValue('cmi.location')).toBe('');
    expect(api.GetLastError()).toBe('123');
    expect(api.SetValue('cmi.location', '1')).toBe('false');
    expect(api.GetLastError()).toBe('133');
    expect(api.Initialize('')).toBe('false');
    expect(api.GetLastError()).toBe('104');
  });

  it('distinguishes unset values, ranges and types', () => {
    const {api} = setup2004();
    api.Initialize('');
    expect(api.GetValue('cmi._version')).toBe('1.0');
    expect(api.GetValue('cmi.entry')).toBe('resume');
    expect(api.GetValue('cmi.completion_status')).toBe('unknown');
    expect(api.GetValue('cmi.location')).toBe('');
    expect(api.GetLastError()).toBe('403');
    expect(api.SetValue('cmi.score.scaled', '1.5')).toBe('false');
    expect(api.GetLastError()).toBe('407');
    expect(api.SetValue('cmi.score.scaled', 'high')).toBe('false');
    expect(api.GetLastError()).toBe('406');
    expect(api.SetValue('cmi.progress_measure', '0.4')).toBe('true');
    expect(api.SetValue('cmi.session_time', 'PT1M30S')).toBe('true');
    expect(api.SetValue('cmi.session_time', '00:01:30')).toBe('false');
    expect(api.SetValue('cmi.learner_name', 'X')).toBe('false');
    expect(api.GetLastError()).toBe('404');
    expect(api.GetValue('cmi.exit')).toBe('');
    expect(api.GetLastError()).toBe('405');
    expect(api.GetErrorString('408')).toBe('Data Model Dependency Not Established');
  });

  it('requires an id before other fields of a new array item', () => {
    const {api} = setup2004();
    api.Initialize('');
    expect(api.SetValue('cmi.interactions.0.result', 'correct')).toBe('false');
    expect(api.GetLastError()).toBe('408');
    expect(api.SetValue('cmi.interactions.0.id', 'q1')).toBe('true');
    expect(api.SetValue('cmi.interactions.0.result', 'correct')).toBe('true');
    expect(api.SetValue('cmi.interactions.0.correct_responses.0.pattern', 'a')).toBe('true');
    expect(api.GetValue('cmi.interactions._count')).toBe('1');
    expect(api.GetValue('cmi.interactions.0.id')).toBe('q1');
    expect(api.GetValue('cmi.interactions.3.id')).toBe('');
    expect(api.GetLastError()).toBe('351');
    expect(api.GetValue('cmi.score._children')).toBe('scaled,raw,min,max');
  });
});

describe('time formats', () => {
  it('parses and formats SCORM 1.2 timespans', () => {
    expect(parseTimespan12('0001:30:05.5')).toBe(5405.5);
    expect(parseTimespan12('1:30:05')).toBeNull();
    expect(formatTimespan12(5405.5)).toBe('0001:30:05.50');
  });

  it('parses and formats SCORM 2004 durations', () => {
    expect(parseDuration2004('PT1H30M5.5S')).toBe(5405.5);
    expect(parseDuration2004('P1DT2H')).toBe(93_600);
    expect(parseDuration2004('PT')).toBeNull();
    expect(parseDuration2004('P')).toBeNull();
    expect(formatDuration2004(5405.5)).toBe('PT1H30M5.5S');
  });
});

describe('lessonProgressFromCmi', () => {
  it('maps SCORM 1.2 lesson status', () => {
    expect(lessonProgressFromCmi('1.2', {'cmi.core.lesson_status': 'passed'})).toEqual({
      status: 'completed',
      percent: 100,
    });
    expect(lessonProgressFromCmi('1.2', {'cmi.core.lesson_status': 'failed'}).status).toBe(
      'in_progress',
    );
  });

  it('maps SCORM 2004 completion, success and progress', () => {
    expect(lessonProgressFromCmi('2004', {'cmi.completion_status': 'completed'}).status).toBe(
      'completed',
    );
    expect(
      lessonProgressFromCmi('2004', {
        'cmi.completion_status': 'completed',
        'cmi.success_status': 'failed',
      }).status,
    ).toBe('in_progress');
    expect(lessonProgressFromCmi('2004', {'cmi.progress_measure': '0.42'})).toEqual({
      status: 'in_progress',
      percent: 42,
    });
  });
});

describe('commit payload', () => {
  it('leaves out seeded keywords and read-only elements', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const runtime = new ScormRuntime({
      version: '1.2',
      initialValues: {
        'cmi.core._children': 'student_id',
        'cmi.objectives._count': '0',
        'cmi.core.student_id': 'u1',
        'cmi.core.lesson_status': 'not attempted',
      },
      send,
    });
    const api = runtime.createApi() as Scorm12Api;
    api.LMSInitialize('');
    api.LMSSetValue('cmi.core.lesson_status', 'completed');
    api.LMSCommit('');
    await Promise.resolve();
    const cmi = send.mock.calls[0]?.[0].cmi as Record<string, string>;
    expect(Object.keys(cmi)).toEqual(['cmi.core.lesson_status']);
  });
});
