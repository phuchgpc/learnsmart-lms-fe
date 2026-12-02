/**
 * Version-neutral SCORM data model store: element definitions, `_children` / `_count`
 * keywords, arrays (`cmi.interactions.n.…`) and value validation. The 1.2 and 2004 APIs map
 * its errors to their own numeric codes.
 */

export type DataModelError =
  /** Not an element of this data model. */
  | 'undefined'
  | 'readOnly'
  | 'writeOnly'
  /** Wrong format / vocabulary. */
  | 'type'
  /** Number outside the allowed range. */
  | 'range'
  /** Never set and no default (2004 error 403; 1.2 returns ""). */
  | 'notInitialized'
  /** `_children` on an element that has none. */
  | 'noChildren'
  /** `_count` on an element that is not an array. */
  | 'noCount'
  /** Setting `_children` / `_count`. */
  | 'keywordWrite'
  /** 2004: a new array item must get its `id` first. */
  | 'dependency'
  /** Array index beyond `_count`. */
  | 'arrayIndex';

export type Result<T> = {ok: true; value: T} | {ok: false; error: DataModelError};

/** Returns the error for an invalid value, or null. Values are always strings. */
export type Validator = (value: string) => 'type' | 'range' | null;

export interface ElementSpec {
  /** Element path with `n` for array indexes, e.g. `cmi.interactions.n.id`. */
  path: string;
  access: 'ro' | 'rw' | 'wo';
  validate?: Validator;
}

export interface DataModelSpec {
  elements: readonly ElementSpec[];
  /** `_children` values by path (with `n`). */
  children: Readonly<Record<string, string>>;
  /** Array paths (with `n`), e.g. `cmi.interactions`, `cmi.interactions.n.objectives`. */
  arrays: readonly string[];
  /** 2004: new items of arrays that have an `id` must set it first. */
  isIdFirst: boolean;
}

const ok = <T>(value: T): Result<T> => ({ok: true, value});
const fail = <T>(error: DataModelError): Result<T> => ({ok: false, error});

/** `cmi.interactions.3.objectives.0.id` → path `cmi.interactions.n.objectives.n.id`. */
function normalize(element: string): string {
  return element
    .split('.')
    .map(part => (/^\d+$/.test(part) ? 'n' : part))
    .join('.');
}

export class DataModel {
  private readonly specs: Map<string, ElementSpec>;
  private readonly values = new Map<string, string>();

  constructor(private readonly spec: DataModelSpec) {
    this.specs = new Map(spec.elements.map(element => [element.path, element]));
  }

  /** LMS-side write (initial state): no access or validation checks. */
  seed(values: Record<string, string>) {
    for (const [element, value] of Object.entries(values)) this.values.set(element, value);
  }

  get(element: string): Result<string> {
    if (element.endsWith('._children')) {
      const parent = normalize(element.slice(0, -'._children'.length));
      const children = this.spec.children[parent];
      if (children !== undefined) return ok(children);
      return fail(this.isKnown(parent) ? 'noChildren' : 'undefined');
    }
    if (element.endsWith('._count')) {
      const parent = element.slice(0, -'._count'.length);
      if (this.spec.arrays.includes(normalize(parent))) return ok(String(this.count(parent)));
      return fail(this.isKnown(normalize(parent)) ? 'noCount' : 'undefined');
    }

    const spec = this.specs.get(normalize(element));
    if (!spec) return fail('undefined');
    if (spec.access === 'wo') return fail('writeOnly');
    if (!this.indexesExist(element)) return fail('arrayIndex');
    const value = this.values.get(element);
    return value === undefined ? fail('notInitialized') : ok(value);
  }

  set(element: string, value: string): Result<void> {
    if (element.endsWith('._children') || element.endsWith('._count')) return fail('keywordWrite');
    const path = normalize(element);
    const spec = this.specs.get(path);
    if (!spec) return fail('undefined');
    if (spec.access === 'ro') return fail('readOnly');

    const arrayCheck = this.checkArrayWrite(element);
    if (arrayCheck) return fail(arrayCheck);

    const invalid = spec.validate?.(value);
    if (invalid) return fail(invalid);

    this.values.set(element, value);
    return ok(undefined);
  }

  /**
   * Values the SCO may write (rw / wo), for commits. The LMS seeds keywords (`._children`,
   * `._count`) and read-only elements: the backend rejects them with `invalid_cmi`
   * (`not_writable`), so only elements with a writable spec go out.
   */
  writableValues(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [element, value] of this.values) {
      const access = this.specs.get(normalize(element))?.access;
      if (access && access !== 'ro') result[element] = value;
    }
    return result;
  }

  /** Current value regardless of access (LMS-side read), or undefined. */
  peek(element: string): string | undefined {
    return this.values.get(element);
  }

  private isKnown(path: string): boolean {
    return (
      this.specs.has(path) ||
      this.spec.arrays.includes(path) ||
      this.spec.elements.some(element => element.path.startsWith(`${path}.`))
    );
  }

  /** Number of items in a concrete array path (`cmi.interactions.0.objectives`). */
  private count(arrayPath: string): number {
    const prefix = `${arrayPath}.`;
    let max = -1;
    for (const key of this.values.keys()) {
      if (!key.startsWith(prefix)) continue;
      const index = /^(\d+)\./.exec(key.slice(prefix.length))?.[1];
      if (index !== undefined) max = Math.max(max, Number(index));
    }
    return max + 1;
  }

  /** Each array index along the path names an existing item. */
  private indexesExist(element: string): boolean {
    const parts = element.split('.');
    return parts.every((part, position) => {
      if (!/^\d+$/.test(part)) return true;
      return Number(part) < this.count(parts.slice(0, position).join('.'));
    });
  }

  /** Indexes may name an existing item or the next one; a new item may need its id first. */
  private checkArrayWrite(element: string): DataModelError | null {
    const parts = element.split('.');
    for (let position = 0; position < parts.length; position++) {
      const part = parts[position] as string;
      if (!/^\d+$/.test(part)) continue;
      const arrayPath = parts.slice(0, position).join('.');
      const count = this.count(arrayPath);
      const index = Number(part);
      if (index > count) return 'arrayIndex';
      if (index === count && this.spec.isIdFirst) {
        const itemSpecPath = `${normalize(arrayPath)}.n`;
        const field = parts.slice(position + 1).join('.');
        if (this.specs.has(`${itemSpecPath}.id`) && field !== 'id') return 'dependency';
      }
    }
    return null;
  }
}

/* Validators ---------------------------------------------------------------- */

export const anyString: Validator = () => null;

export const maxLength =
  (limit: number): Validator =>
  value =>
    value.length <= limit ? null : 'type';

export const vocabulary =
  (...allowed: string[]): Validator =>
  value =>
    allowed.includes(value) ? null : 'type';

const DECIMAL = /^-?\d+(\.\d+)?$|^-?\.\d+$/;

/** Real number, optionally within [min, max]; `isBlankAllowed` accepts "" (1.2 scores). */
export const decimal =
  ({
    min,
    max,
    isBlankAllowed = false,
  }: {min?: number; max?: number; isBlankAllowed?: boolean} = {}): Validator =>
  value => {
    if (value === '' && isBlankAllowed) return null;
    if (!DECIMAL.test(value)) return 'type';
    const number = Number(value);
    if ((min !== undefined && number < min) || (max !== undefined && number > max)) return 'range';
    return null;
  };

export const integer =
  (min: number, max: number): Validator =>
  value => {
    if (!/^-?\d+$/.test(value)) return 'type';
    const number = Number(value);
    return number < min || number > max ? 'range' : null;
  };

export const oneOf =
  (...validators: Validator[]): Validator =>
  value =>
    validators.some(validate => validate(value) === null) ? null : 'type';

export const matching =
  (pattern: RegExp): Validator =>
  value =>
    pattern.test(value) ? null : 'type';
