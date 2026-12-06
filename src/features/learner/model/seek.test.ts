import {describe, expect, it} from 'vitest';
import {advanceReach, clampSeek, isForbiddenJump} from './seek';

describe('clampSeek', () => {
  it('keeps a seek inside the video', () => {
    const free = {duration: 100, reach: 0, isLocked: false};
    expect(clampSeek(-5, free)).toBe(0);
    expect(clampSeek(40, free)).toBe(40);
    expect(clampSeek(500, free)).toBe(100);
  });

  it('does not go past the furthest point in a required video, but may go back', () => {
    const locked = {duration: 100, reach: 30, isLocked: true};
    expect(clampSeek(80, locked)).toBe(30);
    expect(clampSeek(12, locked)).toBe(12);
  });

  it('copes with an unknown duration', () => {
    expect(clampSeek(50, {duration: NaN, reach: 0, isLocked: false})).toBe(50);
    expect(clampSeek(50, {duration: NaN, reach: 20, isLocked: true})).toBe(20);
  });
});

describe('reach', () => {
  it('follows normal playback and ignores jumps', () => {
    expect(advanceReach(10, 10.4)).toBe(10.4);
    expect(advanceReach(10, 40)).toBe(10);
    expect(advanceReach(10, 5)).toBe(10);
  });

  it('flags a jump past the furthest point, not ordinary playback', () => {
    expect(isForbiddenJump(10.5, 10)).toBe(false);
    expect(isForbiddenJump(25, 10)).toBe(true);
    expect(isForbiddenJump(3, 10)).toBe(false);
  });
});
