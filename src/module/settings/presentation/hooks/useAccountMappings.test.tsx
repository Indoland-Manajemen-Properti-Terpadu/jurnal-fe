import { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import apiClient from '@/lib/http/apiClient';
import { useUpdateAccountMappingBatch } from './useAccountMappings';

vi.mock('@/lib/http/apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));
vi.mock('@/i18n', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        'notify.success': 'Berhasil',
        'notify.failure': 'Gagal',
        'notify.mapping.batchSaved': 'Semua perubahan pemetaan akun berhasil disimpan.',
        'notify.mapping.batchFailed': 'Gagal menyimpan perubahan pemetaan akun batch.',
      })[key] ?? key,
    currentLanguage: 'id',
  }),
}));

const apiError = (status: number, message: string) =>
  Object.assign(new Error('failed'), {
    isAxiosError: true,
    response: { status, data: { message } },
  });

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper, invalidate };
};

beforeEach(() => {
  Object.values(vi.mocked(apiClient)).forEach((fn) => fn.mockReset());
  vi.mocked(notifications.show).mockReset();
});

describe('useUpdateAccountMappingBatch', () => {
  it('shows a safe Indonesian business refusal from the API', async () => {
    const message = 'Pemetaan purchase_unbilled_payable ditahan karena saldo akrual masih terbuka.';
    vi.mocked(apiClient.put).mockRejectedValue(apiError(400, message));
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useUpdateAccountMappingBatch(), { wrapper });

    act(() => result.current.mutate([{ id: 'mapping-id', account: 'account-id' }]));
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(apiClient.put).toHaveBeenCalledWith('/v1/settings/account-mappings/batch', {
      mappings: [{ id: 'mapping-id', account: 'account-id' }],
    });
    expect(invalidate).not.toHaveBeenCalled();
    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({ color: 'red', message })
    );
  });

  it('keeps internal server details out of the notification', async () => {
    vi.mocked(apiClient.put).mockRejectedValue(apiError(500, 'stack trace from database'));
    const { wrapper } = setup();
    const { result } = renderHook(() => useUpdateAccountMappingBatch(), { wrapper });

    act(() => result.current.mutate([{ id: 'mapping-id', account: 'account-id' }]));
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({
        color: 'red',
        message: 'Gagal menyimpan perubahan pemetaan akun batch.',
      })
    );
    expect(notifications.show).not.toHaveBeenCalledWith(
      expect.objectContaining({ message: 'stack trace from database' })
    );
  });
});
