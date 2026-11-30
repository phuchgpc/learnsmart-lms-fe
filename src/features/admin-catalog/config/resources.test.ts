import {describe, expect, it} from 'vitest';
import type {CatalogResource} from '../model/types';
import {availableResourceActions, resourceActionBlock, resourceSummary} from './resources';

const resource = (overrides: Partial<CatalogResource> = {}): CatalogResource => ({
  id: 'v-1',
  kind: 'video',
  original_name: 'chao-hoi.mp4',
  size_bytes: 52_428_800,
  state: 'ready',
  duration_seconds: 21,
  version: null,
  error: null,
  uploaded_by: {id: 'u-1', full_name: 'Đặng Thu Trang'},
  created_at: '2026-11-01T00:00:00Z',
  usages: [],
  can_delete: true,
  ...overrides,
});

describe('resource library config', () => {
  it('summarises kind, size and what is known once ready', () => {
    expect(resourceSummary(resource())).toBe('Video · 50 MB · 0:21');
    expect(resourceSummary(resource({state: 'processing', duration_seconds: null}))).toBe(
      'Video · 50 MB',
    );
    expect(
      resourceSummary(resource({kind: 'scorm', version: '2004', duration_seconds: null})),
    ).toBe('SCORM 2004 · 50 MB');
  });

  it('offers re-encoding only for failed videos', () => {
    expect(availableResourceActions(resource())).toEqual(['details', 'remove']);
    expect(availableResourceActions(resource({state: 'failed'}))).toEqual([
      'details',
      'retry',
      'remove',
    ]);
    expect(availableResourceActions(resource({kind: 'scorm', state: 'invalid'}))).toEqual([
      'details',
      'remove',
    ]);
  });

  it('explains why a file cannot be deleted', () => {
    const usage = {
      course: {id: 'c-1', title: 'Khoá 1', status: 'published' as const},
      lesson: {id: 'l-1', title: 'Bài 1'},
      can_manage: true,
    };
    expect(resourceActionBlock('remove', resource())).toBeNull();
    expect(resourceActionBlock('remove', resource({usages: [usage, usage]}))).toBe(
      'Đang dùng ở 2 bài học',
    );
    expect(resourceActionBlock('remove', resource({can_delete: false}))).toBe(
      'Chỉ người tải lên hoặc master admin mới xoá được',
    );
    expect(resourceActionBlock('details', resource({can_delete: false}))).toBeNull();
  });
});
