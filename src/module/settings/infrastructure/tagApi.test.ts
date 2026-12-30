import { describe, expect, it, vi } from 'vitest';
import { fetchTags } from './settingApi';

const http = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@/lib/http/apiClient', () => ({ default: http }));

describe('fetchTags', () => {
  it('reads every page, not only the first ten the service returns by default', async () => {
    const page = (ids: string[]) => ({
      data: { data: { data: ids.map((id) => ({ id, name: id })), pagination: { totalPages: 2 } } },
    });
    http.get.mockResolvedValueOnce(page(['a'])).mockResolvedValueOnce(page(['b']));
    await expect(fetchTags({ search: 'x' })).resolves.toHaveLength(2);
    expect(http.get.mock.calls.map((call) => call[0])).toEqual([
      '/v1/tags?page=1&limit=100&search=x',
      '/v1/tags?page=2&limit=100&search=x',
    ]);
  });
});
