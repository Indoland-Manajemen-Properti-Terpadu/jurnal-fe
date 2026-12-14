import { fireEvent } from '@testing-library/react';
import { render, screen, userEvent } from '@test-utils';
import { estimateBill, type BillSourceDoc } from '@/module/purchases/domain/billSources';
import { BillEstimateSummary, BillPickedItems } from './BillPickedItems';

const doc = {
  id: 'gr1',
  number: 'FPB/1',
  orderId: 'po1',
  orderNumber: 'PO/1',
  isPriceIncludeTax: false,
  lines: [
    {
      purchaseOrderItemId: 'a',
      receiptItemId: 'r-a',
      description: 'Kertas A4',
      openQty: 20,
      unitPrice: 52000,
      taxRate: 11,
      schedule: null,
    },
  ],
  orderLines: [],
} as unknown as BillSourceDoc;

describe('BillPickedItems', () => {
  it('shows what is open and lets the person type a smaller quantity', async () => {
    const onQuantity = vi.fn();
    render(
      <BillPickedItems source="RECEIPT" estimate={estimateBill([doc])} onQuantity={onQuantity} />
    );

    const field = screen.getByRole('textbox', { name: /Qty difakturkan untuk Kertas A4/ });
    expect(field).toHaveValue('20');

    await userEvent.clear(field);
    await userEvent.type(field, '10');

    expect(onQuantity).toHaveBeenLastCalledWith('gr1-a', 10);
  });

  it('never accepts more than is open', async () => {
    const onQuantity = vi.fn();
    render(
      <BillPickedItems source="RECEIPT" estimate={estimateBill([doc])} onQuantity={onQuantity} />
    );

    const field = screen.getByRole('textbox', { name: /Qty difakturkan untuk Kertas A4/ });
    await userEvent.clear(field);
    await userEvent.type(field, '99');

    expect(onQuantity).toHaveBeenLastCalledWith('gr1-a', 20);
  });

  it('clamps a negative quantity to zero', () => {
    const onQuantity = vi.fn();
    render(
      <BillPickedItems source="RECEIPT" estimate={estimateBill([doc])} onQuantity={onQuantity} />
    );

    fireEvent.change(screen.getByRole('textbox', { name: /Qty difakturkan untuk Kertas A4/ }), {
      target: { value: '-3' },
    });

    expect(onQuantity).toHaveBeenLastCalledWith('gr1-a', 0);
  });
});

describe('BillEstimateSummary', () => {
  it('shows the subtotal and payable without an extra explanatory row', () => {
    render(<BillEstimateSummary estimate={estimateBill([doc])} />);

    expect(screen.getByText('Nilai sebelum pajak')).toBeInTheDocument();
    expect(screen.getByText('Hutang ke vendor')).toBeInTheDocument();
    expect(screen.queryByText(/perkiraan|Perkiraan/)).not.toBeInTheDocument();
  });

  it('shows the system figures instead once they arrive', () => {
    render(
      <BillEstimateSummary
        estimate={estimateBill([doc])}
        preview={{
          taxBase: 760000,
          taxAmount: 83600,
          total: 843600,
          withholdingAmount: 0,
          retentionAmount: 3000,
          finalAmount: 840600,
          dueDate: null,
          precision: 2,
          priceChangePending: false,
          pendingPriceChange: null,
          advanceDeductionAmount: 125000,
          payableAfterAdvance: 715600,
          advanceApplications: [{ amount: 125000 }],
          paymentStages: [{ label: 'Termin 1 dari 3 — 40% setelah BAPP' }],
          advanceOnlyPriceChangeEligible: false,
        }}
      />
    );

    expect(screen.queryByText(/Dihitung oleh sistem/)).not.toBeInTheDocument();
    expect(screen.getByText(/840\.600/)).toBeInTheDocument();
    expect(screen.getByText('Hutang sebelum potongan DP')).toBeInTheDocument();
    expect(screen.getByText('Potongan DP')).toBeInTheDocument();
    expect(screen.getByText('Retensi ditahan')).toBeInTheDocument();
    expect(screen.getByText('Hutang setelah DP')).toBeInTheDocument();
    expect(screen.getByText(/715\.600/)).toBeInTheDocument();
  });

  it('shows the complete service stage labels returned by the preview', () => {
    render(
      <BillEstimateSummary
        estimate={estimateBill([doc])}
        preview={{
          taxBase: 760000,
          taxAmount: 83600,
          total: 843600,
          withholdingAmount: 0,
          retentionAmount: 0,
          finalAmount: 843600,
          dueDate: null,
          precision: 2,
          priceChangePending: false,
          pendingPriceChange: null,
          advanceDeductionAmount: null,
          payableAfterAdvance: null,
          advanceApplications: null,
          paymentStages: [{ label: 'Termin jasa Januari hingga Maret' }],
          advanceOnlyPriceChangeEligible: false,
        }}
        showPaymentStages
      />
    );

    expect(screen.getByText('Termin jasa Januari hingga Maret')).toBeInTheDocument();
  });

  it('tells which line is the advance of the order', () => {
    const advanceDoc = {
      ...doc,
      lines: [],
      orderLines: [
        {
          purchaseOrderItemId: 'dp',
          receiptItemId: '',
          description: 'Jasa servis AC — Uang muka 20%',
          openQty: 1,
          unitPrice: 420000,
          taxRate: 11,
          schedule: { kind: 'ADVANCE', seq: 1, of: 1, periodFrom: null, periodTo: null },
        },
      ],
    } as unknown as BillSourceDoc;
    render(
      <BillPickedItems
        source="RECEIPT"
        estimate={estimateBill([advanceDoc])}
        onQuantity={vi.fn()}
      />
    );

    expect(screen.getByText('Uang muka (DP)')).toBeInTheDocument();
  });

  it('shows no advance tag on an ordinary line', () => {
    render(
      <BillPickedItems source="RECEIPT" estimate={estimateBill([doc])} onQuantity={vi.fn()} />
    );

    expect(screen.queryByText('Uang muka (DP)')).not.toBeInTheDocument();
    expect(screen.getByText('Pencocokan 3 arah')).toBeInTheDocument();
  });

  it('hides the receipt matching reminder for a bill that only contains an advance', () => {
    const advanceDoc = {
      ...doc,
      lines: [],
      orderLines: [
        {
          purchaseOrderItemId: 'dp',
          receiptItemId: '',
          description: 'Jasa servis AC — Uang muka 20%',
          openQty: 1,
          unitPrice: 420000,
          taxRate: 11,
          schedule: { kind: 'ADVANCE', seq: 1, of: 1, periodFrom: null, periodTo: null },
        },
      ],
    } as unknown as BillSourceDoc;
    render(
      <BillPickedItems
        source="RECEIPT"
        estimate={estimateBill([advanceDoc])}
        onQuantity={vi.fn()}
      />
    );

    expect(screen.queryByText('Pencocokan 3 arah')).not.toBeInTheDocument();
  });

  it('uses order terminology and two-way matching when billing without a receipt', () => {
    render(<BillPickedItems source="ORDER" estimate={estimateBill([doc])} onQuantity={vi.fn()} />);

    expect(screen.getByText('Pesanan')).toBeInTheDocument();
    expect(screen.getByText('Harga PO/SPK')).toBeInTheDocument();
    expect(screen.getByText('Pencocokan 2 arah')).toBeInTheDocument();
    expect(screen.queryByText('Pencocokan 3 arah')).not.toBeInTheDocument();
  });
});
