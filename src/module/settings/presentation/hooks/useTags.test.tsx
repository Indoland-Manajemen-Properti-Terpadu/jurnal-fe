import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/http/apiError';
import { useCreateTag, useDeleteTag } from './useTags';

const api = vi.hoisted(() => ({ createTag: vi.fn(), deleteTag: vi.fn() }));

vi.mock('@/module/settings/infrastructure/settingApi', () => api);
vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));

const client = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

describe('tag mutations', () => {
  it('says why a name was refused', async () => {
    api.createTag.mockRejectedValue(
      new ApiError({ kind: 'domain', status: 409, serverMessage: 'Nama tag sudah digunakan' })
    );
    const { result } = renderHook(() => useCreateTag(), { wrapper });
    result.current.mutate({ name: 'Air' });
    await waitFor(() =>
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Nama tag sudah digunakan' })
      )
    );
  });

  it('re-reads the products after a tag is removed', async () => {
    api.deleteTag.mockResolvedValue(undefined);
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useDeleteTag(), { wrapper });
    result.current.mutate('1');
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['products'] }));
  });
});
