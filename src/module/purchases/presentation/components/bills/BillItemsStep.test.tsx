import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@test-utils';
import { emptyBillForm } from '@/module/purchases/domain/billForm';
import { estimateBill, type BillSourceDoc } from '@/module/purchases/domain/billSources';
import { BillItemsStep } from './BillItemsStep';

describe('BillItemsStep', () => {
  it.each(['RECEIPT', 'ORDER'] as const)(
    'opens the PO/SPK price request from a %s bill',
    (source) => {
      const setDialogOpened = vi.fn();
      const pricing = {
        hasQuantity: true,
        previewReady: false,
        previewLoading: false,
        previewError: true,
      } as ComponentProps<typeof BillItemsStep>['pricing'];
      const priceChange = {
        gate: {
          canRequest: true,
          canSave: false,
          splitOrders: false,
          priceChangePending: false,
        },
        requestDisabled: false,
        setDialogOpened,
        order: { isFetching: false },
        refreshStatus: vi.fn(),
      } as unknown as ComponentProps<typeof BillItemsStep>['priceChange'];

      render(
        <BillItemsStep
          source={source}
          picked={[]}
          values={emptyBillForm('2026-11-30')}
          errors={{ fields: {}, lines: {} }}
          showErrors={false}
          quantityError={false}
          estimate={estimateBill([], {})}
          pricing={pricing}
          priceChange={priceChange}
          footer={null}
          onQuantity={vi.fn()}
          onLinesChange={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Ubah harga PO/SPK' }));
      expect(setDialogOpened).toHaveBeenCalledWith(true);
    }
  );

  it('hides the PO/SPK price action for a DP invoice without CBD eligibility', () => {
    const advance = {
      id: 'spk1',
      number: 'SPK/1',
      orderNumber: 'SPK/1',
      vendor: { id: 'vendor1', name: 'PT Vendor' },
      isPriceIncludeTax: false,
      lines: [
        {
          purchaseOrderItemId: 'advance1',
          receiptItemId: '',
          description: 'Uang muka 20%',
          openQty: 1,
          unitPrice: 500000,
          taxRate: 0,
          schedule: { kind: 'ADVANCE' as const, seq: 1, of: 1, periodFrom: null, periodTo: null },
        },
      ],
      orderLines: [],
    } as unknown as BillSourceDoc;
    const pricing = {
      hasQuantity: true,
      previewReady: true,
      previewLoading: false,
      previewError: false,
    } as ComponentProps<typeof BillItemsStep>['pricing'];
    const priceChange = {
      gate: { canRequest: false, canSave: true, splitOrders: false, priceChangePending: false },
      order: { isFetching: false },
    } as unknown as ComponentProps<typeof BillItemsStep>['priceChange'];

    render(
      <BillItemsStep
        source="ORDER"
        picked={[advance]}
        values={emptyBillForm('2026-11-30')}
        errors={{ fields: {}, lines: {} }}
        showErrors={false}
        quantityError={false}
        estimate={estimateBill([advance])}
        pricing={pricing}
        priceChange={priceChange}
        footer={null}
        onQuantity={vi.fn()}
        onLinesChange={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: 'Ubah harga PO/SPK' })).not.toBeInTheDocument();
  });
});
