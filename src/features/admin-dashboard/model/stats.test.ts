import {describe, expect, it} from 'vitest';
import {completionRate, share} from './stats';

describe('share', () => {
  it('rounds to a whole percentage and never divides by zero', () => {
    expect(share(1, 3)).toBe(33);
    expect(share(2, 3)).toBe(67);
    expect(share(0, 0)).toBe(0);
    expect(completionRate({total: 22, not_started: 8, in_progress: 7, completed: 7})).toBe(32);
  });
});
