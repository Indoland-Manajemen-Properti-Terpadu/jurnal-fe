import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { getPayment, previewBill } from '@/module/purchases/infrastructure/purchaseApi';
import type { PurchaseBillInput } from '@/module/purchases/domain/purchaseInputs';
import { useBillPreview, usePayment } from './usePurchaseQueries';

vi.mock('@/module/purchases/infrastructure/purchaseApi', () => ({
  getPayment: vi.fn(),
  previewBill: vi.fn(),
}));

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
};

describe('usePayment', () => {
  it('does not fetch payment details when payment access is absent', () => {
    const { client, wrapper } = setup();
    const { result } = renderHook(() => usePayment('payment-1', false), { wrapper });

    expect(getPayment).not.toHaveBeenCalled();
    expect(result.current.fetchStatus).toBe('idle');
    expect(
      client.getQueryState(['purchases', 'anonymous', 'payments', 'detail', 'payment-1'])
    ).toMatchObject({ fetchStatus: 'idle' });
  });
});

describe('useBillPreview', () => {
  it('aborts an in-flight preview when the form stops observing it', async () => {
    vi.mocked(previewBill).mockImplementation(() => new Promise(() => {}));
    const { wrapper } = setup();
    const input = { source: 'ORDER' } as PurchaseBillInput;
    const { unmount } = renderHook(() => useBillPreview(input), { wrapper });

    await waitFor(() => expect(previewBill).toHaveBeenCalledOnce());
    const signal = vi.mocked(previewBill).mock.calls[0][1];
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });
});
