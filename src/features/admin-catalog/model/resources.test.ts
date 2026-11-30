import {describe, expect, it} from 'vitest';
import {deleteBlock, hasPendingResources, resourceStatusOf} from './resources';
import type {CatalogResource} from './types';

const resource = (overrides: Partial<CatalogResource> = {}): CatalogResource => ({
  id: 'v-1',
  kind: 'video',
  original_name: 'chao-hoi.mp4',
  size_bytes: 1024,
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

const usage = {
  course: {id: 'c-1', title: 'Khoá 1', status: 'draft' as const},
  lesson: {id: 'l-1', title: 'Bài 1'},
  can_manage: true,
};

describe('resource library model', () => {
  it('groups states like the API status filter', () => {
    expect(resourceStatusOf('ready')).toBe('ready');
    expect(resourceStatusOf('processing')).toBe('processing');
    expect(resourceStatusOf('validating')).toBe('processing');
    expect(resourceStatusOf('failed')).toBe('error');
    expect(resourceStatusOf('invalid')).toBe('error');
  });

  it('polls only while something is encoding or validating', () => {
    expect(hasPendingResources([resource(), resource({state: 'failed'})])).toBe(false);
    expect(hasPendingResources([resource(), resource({kind: 'scorm', state: 'validating'})])).toBe(
      true,
    );
  });

  it('blocks deleting resources of others and resources in use', () => {
    expect(deleteBlock(resource())).toBeNull();
    expect(deleteBlock(resource({can_delete: false}))).toBe('not_allowed');
    expect(deleteBlock(resource({usages: [usage]}))).toBe('in_use');
  });
});
