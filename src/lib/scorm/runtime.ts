import {DataModel, type DataModelError} from './dataModel';
import {scorm12Spec} from './model12';
import {scorm2004Spec} from './model2004';

export type ScormVersion = '1.2' | '2004';

/** What the runtime sends to the LMS on each commit. */
export interface CommitPayload {
  version: ScormVersion;
  /** Values the SCO wrote (read-write and write-only elements). */
  cmi: Record<string, string>;
  /** Seconds since Initialize: the fallback when the SCO reports no session time. */
  elapsed_seconds: number;
  /** Last commit of the session (Terminate / LMSFinish, or the page closing). */
  is_final: boolean;
}

export interface ScormRuntimeOptions {
  version: ScormVersion;
  /** Start values from `scorm12Defaults` / `scorm2004Defaults`. */
  initialValues: Record<string, string>;
  /** Sends a commit; rejects on failure. `keepalive` when the page may be closing. */
  send: (payload: CommitPayload, options: {keepalive: boolean}) => Promise<unknown>;
  /** After each commit attempt (success or failure). */
  onCommit?: (result: {ok: boolean; isFinal: boolean}) => void;
  now?: () => number;
}

/** window.API (SCORM 1.2). */
export interface Scorm12Api {
  LMSInitialize(arg: string): string;
  LMSFinish(arg: string): string;
  LMSGetValue(element: string): string;
  LMSSetValue(element: string, value: string): string;
  LMSCommit(arg: string): string;
  LMSGetLastError(): string;
  LMSGetErrorString(code: string): string;
  LMSGetDiagnostic(code: string): string;
}

/** window.API_1484_11 (SCORM 2004). */
export interface Scorm2004Api {
  Initialize(arg: string): string;
  Terminate(arg: string): string;
  GetValue(element: string): string;
  SetValue(element: string, value: string): string;
  Commit(arg: string): string;
  GetLastError(): string;
  GetErrorString(code: string): string;
  GetDiagnostic(code: string): string;
}

type Phase = 'notInitialized' | 'running' | 'terminated';
type Operation = 'initialize' | 'terminate' | 'get' | 'set' | 'commit';

/** Error codes per version: lifecycle errors, then data model errors for get / set. */
const CODES = {
  '1.2': {
    argument: 201,
    beforeInit: {initialize: 0, terminate: 301, get: 301, set: 301, commit: 301},
    afterTerminate: {initialize: 101, terminate: 301, get: 301, set: 301, commit: 301},
    alreadyInitialized: 101,
    emptyElement: {get: 201, set: 201},
    model: {
      undefined: 401,
      readOnly: 403,
      writeOnly: 404,
      type: 405,
      range: 405,
      notInitialized: 0,
      noChildren: 202,
      noCount: 203,
      keywordWrite: 402,
      dependency: 201,
      arrayIndex: 201,
    },
    strings: {
      0: 'No error',
      101: 'General exception',
      201: 'Invalid argument error',
      202: 'Element cannot have children',
      203: 'Element not an array - cannot have count',
      301: 'Not initialized',
      401: 'Not implemented error',
      402: 'Invalid set value, element is a keyword',
      403: 'Element is read only',
      404: 'Element is write only',
      405: 'Incorrect data type',
    },
  },
  '2004': {
    argument: 201,
    beforeInit: {initialize: 0, terminate: 112, get: 122, set: 132, commit: 142},
    afterTerminate: {initialize: 104, terminate: 113, get: 123, set: 133, commit: 143},
    alreadyInitialized: 103,
    emptyElement: {get: 301, set: 351},
    model: {
      undefined: 401,
      readOnly: 404,
      writeOnly: 405,
      type: 406,
      range: 407,
      notInitialized: 403,
      noChildren: 301,
      noCount: 301,
      keywordWrite: 404,
      dependency: 408,
      arrayIndex: 351,
    },
    strings: {
      0: 'No Error',
      101: 'General Exception',
      102: 'General Initialization Failure',
      103: 'Already Initialized',
      104: 'Content Instance Terminated',
      111: 'General Termination Failure',
      112: 'Termination Before Initialization',
      113: 'Termination After Termination',
      122: 'Retrieve Data Before Initialization',
      123: 'Retrieve Data After Termination',
      132: 'Store Data Before Initialization',
      133: 'Store Data After Termination',
      142: 'Commit Before Initialization',
      143: 'Commit After Termination',
      201: 'General Argument Error',
      301: 'General Get Failure',
      351: 'General Set Failure',
      391: 'General Commit Failure',
      401: 'Undefined Data Model Element',
      402: 'Unimplemented Data Model Element',
      403: 'Data Model Element Value Not Initialized',
      404: 'Data Model Element Is Read Only',
      405: 'Data Model Element Is Write Only',
      406: 'Data Model Element Type Mismatch',
      407: 'Data Model Element Value Out Of Range',
      408: 'Data Model Dependency Not Established',
    },
  },
} as const satisfies Record<
  ScormVersion,
  {
    argument: number;
    beforeInit: Record<Operation, number>;
    afterTerminate: Record<Operation, number>;
    alreadyInitialized: number;
    emptyElement: Record<'get' | 'set', number>;
    model: Record<DataModelError, number>;
    strings: Record<number, string>;
  }
>;

const bool = (value: boolean) => (value ? 'true' : 'false');

/**
 * SCORM run-time for one SCO session: the API object the content calls, the CMI data, and
 * commits to the LMS. Commits are asynchronous — `Commit` answers "true" at once and the data
 * goes out in order in the background; a failed commit is retried with the next one.
 */
export class ScormRuntime {
  readonly version: ScormVersion;
  private phase: Phase = 'notInitialized';
  private lastError = 0;
  private isDirty = false;
  private startedAt = 0;
  private queue: Promise<void> = Promise.resolve();
  private readonly model: DataModel;
  private readonly codes: (typeof CODES)[ScormVersion];

  constructor(private readonly options: ScormRuntimeOptions) {
    this.version = options.version;
    this.codes = CODES[options.version];
    this.model = new DataModel(options.version === '1.2' ? scorm12Spec : scorm2004Spec);
    this.model.seed(options.initialValues);
  }

  get isRunning() {
    return this.phase === 'running';
  }

  initialize(arg: unknown): boolean {
    if (!this.checkArgument(arg)) return false;
    if (this.phase === 'running') return this.error(this.codes.alreadyInitialized);
    if (this.phase === 'terminated') return this.error(this.codes.afterTerminate.initialize);
    this.phase = 'running';
    this.startedAt = this.now();
    return this.error(0, true);
  }

  terminate(arg: unknown): boolean {
    if (!this.checkPhase('terminate') || !this.checkArgument(arg)) return false;
    this.send(true);
    this.phase = 'terminated';
    return this.error(0, true);
  }

  getValue(element: unknown): string {
    if (!this.checkPhase('get')) return '';
    const name = String(element ?? '');
    const result = name ? this.model.get(name) : null;
    if (result?.ok) {
      this.error(0);
      return result.value;
    }
    this.error(result ? this.codes.model[result.error] : this.codes.emptyElement.get);
    return '';
  }

  setValue(element: unknown, value: unknown): boolean {
    if (!this.checkPhase('set')) return false;
    const name = String(element ?? '');
    if (!name) return this.error(this.codes.emptyElement.set);
    const result = this.model.set(name, String(value ?? ''));
    if (!result.ok) return this.error(this.codes.model[result.error]);
    this.isDirty = true;
    return this.error(0, true);
  }

  commit(arg: unknown): boolean {
    if (!this.checkPhase('commit') || !this.checkArgument(arg)) return false;
    this.send(false);
    return this.error(0, true);
  }

  getLastError(): string {
    return String(this.lastError);
  }

  getErrorString(code: unknown): string {
    const strings: Record<number, string> = this.codes.strings;
    return strings[Number(code)] ?? '';
  }

  getDiagnostic(code: unknown): string {
    return this.getErrorString(code === '' || code === undefined ? this.lastError : code);
  }

  /** Periodic save for content that rarely commits: sends only when something changed. */
  autosave() {
    if (this.phase === 'running' && this.isDirty) this.send(false);
  }

  /** The page is closing without Terminate: send the last data (keepalive) and stop. */
  flush() {
    if (this.phase !== 'running') return;
    this.send(true);
    this.phase = 'terminated';
  }

  /** The object to expose as window.API (1.2) or window.API_1484_11 (2004). */
  createApi(): Scorm12Api | Scorm2004Api {
    const common = {
      getLastError: () => this.getLastError(),
      getErrorString: (code: string) => this.getErrorString(code),
      getDiagnostic: (code: string) => this.getDiagnostic(code),
    };
    if (this.version === '1.2') {
      return {
        LMSInitialize: arg => bool(this.initialize(arg)),
        LMSFinish: arg => bool(this.terminate(arg)),
        LMSGetValue: element => this.getValue(element),
        LMSSetValue: (element, value) => bool(this.setValue(element, value)),
        LMSCommit: arg => bool(this.commit(arg)),
        LMSGetLastError: common.getLastError,
        LMSGetErrorString: common.getErrorString,
        LMSGetDiagnostic: common.getDiagnostic,
      } satisfies Scorm12Api;
    }
    return {
      Initialize: arg => bool(this.initialize(arg)),
      Terminate: arg => bool(this.terminate(arg)),
      GetValue: element => this.getValue(element),
      SetValue: (element, value) => bool(this.setValue(element, value)),
      Commit: arg => bool(this.commit(arg)),
      GetLastError: common.getLastError,
      GetErrorString: common.getErrorString,
      GetDiagnostic: common.getDiagnostic,
    } satisfies Scorm2004Api;
  }

  /** LMS-side read of the current data (e.g. status shown by the player). */
  peek(element: string): string | undefined {
    return this.model.peek(element);
  }

  private send(isFinal: boolean) {
    const payload: CommitPayload = {
      version: this.version,
      cmi: this.model.writableValues(),
      elapsed_seconds: Math.round((this.now() - this.startedAt) / 1000),
      is_final: isFinal,
    };
    this.isDirty = false;
    this.queue = this.queue.then(async () => {
      try {
        await this.options.send(payload, {keepalive: isFinal});
        this.options.onCommit?.({ok: true, isFinal});
      } catch {
        this.isDirty = true; // retried with the next commit
        this.options.onCommit?.({ok: false, isFinal});
      }
    });
  }

  private checkPhase(operation: Exclude<Operation, 'initialize'>): boolean {
    if (this.phase === 'notInitialized') return this.error(this.codes.beforeInit[operation]);
    if (this.phase === 'terminated') return this.error(this.codes.afterTerminate[operation]);
    return true;
  }

  private checkArgument(arg: unknown): boolean {
    return arg === '' || arg === undefined || arg === null ? true : this.error(this.codes.argument);
  }

  /** Records the error code; returns `result` (false by default) for one-line returns. */
  private error(code: number, result = false): boolean {
    this.lastError = code;
    return result;
  }

  private now() {
    return this.options.now?.() ?? Date.now();
  }
}
