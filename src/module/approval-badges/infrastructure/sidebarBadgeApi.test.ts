import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { fetchSidebarBadgeCounts } from './sidebarBadgeApi';
import { emptySidebarBadgeCounts } from '../domain/sidebarBadgeCounts';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(apiClient.get);

describe('fetchSidebarBadgeCounts', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('loads every sidebar count through one uncached endpoint request', async () => {
    get.mockResolvedValue({ data: { data: emptySidebarBadgeCounts } });

    await expect(fetchSidebarBadgeCounts()).resolves.toEqual(emptySidebarBadgeCounts);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/v1/sidebar-badges', {
      adapter: 'fetch',
      fetchOptions: { cache: 'no-store' },
    });
  });
});
