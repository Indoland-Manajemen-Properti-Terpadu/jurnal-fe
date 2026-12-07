import { renderHook } from '@testing-library/react';
import type { BillSourceDoc } from '@/module/purchases/domain/billSources';
import { emptyBillForm } from '@/module/purchases/domain/billForm';
import { useBillPreview } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { useBillPricing } from './useBillPricing';

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useBillPreview: vi.fn(),
}));
vi.mock('@/module/purchases/presentation/hooks/purchaseErrorMessage', () => ({
  usePurchaseErrorMessage: () => () => 'Sisa 0',
}));

const order = {
  id: 'po1',
  number: 'PO/1',
  orderId: 'po1',
  orderNumber: 'PO/1',
  vendor: { id: 'vendor-1' },
  isPriceIncludeTax: false,
  lines: [
    {
      purchaseOrderItemId: 'advance-1',
      receiptItemId: '',
      description: 'Uang Muka (DP)',
      openQty: 1,
      unitPrice: 1000,
      taxRate: 0,
      schedule: { kind: 'ADVANCE', seq: 1, of: 1 },
    },
  ],
  orderLines: [],
} as unknown as BillSourceDoc;

describe('useBillPricing', () => {
  it('hides a late preview response while saving and restores it when the save fails', () => {
    const preview = {
      taxBase: 1000,
      taxAmount: 0,
      total: 1000,
      withholdingAmount: 0,
      retentionAmount: 0,
      finalAmount: 1000,
      dueDate: null,
      precision: null,
      advanceOnlyPriceChangeEligible: false,
      priceChangePending: false,
      pendingPriceChange: null,
    };
    vi.mocked(useBillPreview).mockReturnValue({
      data: preview,
      isFetching: false,
      isPlaceholderData: false,
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useBillPreview>);
    const values = emptyBillForm('2026-12-07');
    const { result, rerender } = renderHook(
      ({ saving }) => useBillPricing('ORDER', values, [order], {}, saving),
      { initialProps: { saving: true } }
    );

    expect(result.current.preview).toBeUndefined();
    expect(result.current.previewReady).toBe(false);
    expect(result.current.previewError).toBe(false);

    rerender({ saving: false });

    expect(result.current.preview).toBe(preview);
    expect(result.current.previewReady).toBe(true);
  });

  it('ignores a late preview failure once a DP bill is being saved', () => {
    vi.mocked(useBillPreview).mockReturnValue({
      data: undefined,
      isFetching: false,
      isPlaceholderData: false,
      isPending: false,
      isError: true,
      error: new Error('Sisa 0'),
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useBillPreview>);
    const values = emptyBillForm('2026-12-07');
    const { result, rerender } = renderHook(
      ({ saving }) => useBillPricing('ORDER', values, [order], {}, saving),
      { initialProps: { saving: false } }
    );

    expect(result.current.previewError).toBe(true);
    rerender({ saving: true });
    expect(result.current.previewError).toBe(false);
    expect(result.current.previewErrorMessage).toBeUndefined();
    expect(result.current.previewLoading).toBe(false);
    expect(useBillPreview).toHaveBeenLastCalledWith(null);
  });
});
