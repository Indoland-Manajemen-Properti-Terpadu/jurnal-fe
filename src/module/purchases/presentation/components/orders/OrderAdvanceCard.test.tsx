import { MemoryRouter } from 'react-router-dom';
import { act, fireEvent, within } from '@testing-library/react';
import { render, screen } from '@test-utils';
import type { OrderAdvanceState } from '@/module/purchases/domain/purchaseDocuments';
import { OrderAdvanceCard } from './OrderAdvanceCard';

const state = (overrides: Partial<OrderAdvanceState> = {}): OrderAdvanceState => ({
  mode: 'BILL',
  amount: 30000000,
  paidAmount: 0,
  billed: false,
  paid: false,
  postedAmount: 0,
  recognizedAmount: 0,
  heldAmount: 0,
  step: 'CREATE_BILL',
  stepLabel: 'Catat faktur DP',
  canCreateBill: true,
  receiptAllowed: false,
  receiptBlockReason: 'FPB/BAPP baru bisa dicatat setelah faktur DP dibayar',
  bills: [],
  paymentRequests: [],
  paymentVouchers: [],
  ...overrides,
});

const renderCard = (advance: OrderAdvanceState) =>
  render(
    <MemoryRouter>
      <OrderAdvanceCard advance={advance} />
    </MemoryRouter>
  );

describe('OrderAdvanceCard', () => {
  it('shows the amount and the step the advance is at', () => {
    renderCard(state());

    expect(screen.getByText('Uang muka (DP)')).toBeInTheDocument();
    expect(screen.getByText('Tahap berikutnya')).toBeInTheDocument();
    expect(screen.getAllByText(/30\.000\.000/).length).toBeGreaterThan(0);
    expect(screen.getByText('Catat faktur DP')).toBeInTheDocument();
  });

  it('labels the billed SPK advance and tracks paid amount against payable amount', () => {
    render(
      <MemoryRouter>
        <OrderAdvanceCard
          advance={state({
            amount: 3485400,
            paidAmount: 3485400,
            paid: true,
            postedAmount: 3140000,
            heldAmount: 3140000,
            step: 'PAID',
            stepLabel: 'DP sudah dibayar',
          })}
          advanceLines={[{ amount: 3240000, discountAmount: 100000, taxAmount: 345400 }]}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Harga DP sebelum diskon').parentElement).toHaveTextContent(
      /3\.240\.000/
    );
    expect(screen.getByText('Diskon DP').parentElement).toHaveTextContent(/100\.000/);
    expect(screen.getByText('DPP DP setelah diskon').parentElement).toHaveTextContent(
      /3\.140\.000/
    );
    expect(screen.getByText('PPN DP').parentElement).toHaveTextContent(/345\.400/);
    expect(screen.getByText('DP harus dibayar (termasuk PPN)')).toBeInTheDocument();
    expect(screen.getByText('Dokumen DP')).toBeInTheDocument();
    expect(screen.getByText('Status pembayaran')).toBeInTheDocument();
    expect(screen.getByText('DP sudah dibayar (100%)').parentElement).toHaveTextContent(
      /3\.485\.400/
    );
    expect(screen.getByText(/Belum dikompensasi/)).toHaveTextContent(/3\.140\.000/);
    expect(screen.getByRole('progressbar', { name: /DP sudah dibayar/ })).toHaveAttribute(
      'aria-valuenow',
      '100'
    );
  });

  it('says plainly that a document is not made yet', () => {
    renderCard(state());

    expect(screen.getByText('Faktur DP')).toBeInTheDocument();
    expect(screen.getAllByText('Belum ada')).toHaveLength(3);
  });

  it('links the documents that exist', () => {
    renderCard(
      state({
        bills: [{ id: 'b1', number: 'FKT/2026/11/0012', status: 'VERIFIED' }],
        paymentRequests: [{ id: 'r1', number: 'PR/2026/11/0001', status: 'APPROVED' }],
        paymentVouchers: [{ id: 'p1', number: 'PV/2026/11/0001', status: 'PAID' }],
      })
    );

    expect(screen.getByRole('link', { name: 'FKT/2026/11/0012' })).toHaveAttribute(
      'href',
      '/purchases/bills/b1'
    );
    expect(screen.getByRole('link', { name: 'PR/2026/11/0001' })).toHaveAttribute(
      'href',
      '/purchases/payment-requests/r1'
    );
    expect(screen.getByRole('link', { name: 'PV/2026/11/0001' })).toHaveAttribute(
      'href',
      '/purchases/payments/p1'
    );
    expect(screen.queryByText('Belum ada')).not.toBeInTheDocument();
  });

  it('says how much of the advance is left once it is booked', () => {
    renderCard(state({ postedAmount: 30000000, recognizedAmount: 7500000, heldAmount: 22500000 }));

    expect(screen.getByText(/Belum dikompensasi/)).toHaveTextContent(/22\.500\.000/);
    expect(screen.getByText(/Belum dikompensasi/)).toHaveTextContent(/30\.000\.000/);
  });

  it('gives no balance sentence before the advance is booked', () => {
    renderCard(state());

    expect(screen.queryByText(/Uang muka tersisa/)).not.toBeInTheDocument();
  });

  it('tells why a receipt waits while the advance is unpaid', () => {
    renderCard(state());

    expect(
      screen.getByText('FPB/BAPP baru bisa dicatat setelah faktur DP dibayar')
    ).toBeInTheDocument();
    expect(screen.getByText('Penerimaan belum bisa dicatat')).toBeInTheDocument();
  });

  it('shows no waiting note once receipts are allowed', () => {
    renderCard(state({ receiptAllowed: true, receiptBlockReason: null }));

    expect(screen.queryByText(/baru bisa dicatat/)).not.toBeInTheDocument();
  });

  it('directs the user to void an active advance invoice before cancelling the advance', () => {
    renderCard(state({ bills: [{ id: 'bill-1', number: 'FKT/1', status: 'VERIFIED' }] }));

    expect(
      screen.getByText(
        'Faktur DP masih aktif. Batalkan faktur DP terlebih dahulu untuk membatalkan uang muka.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buka faktur DP FKT/1' })).toHaveAttribute(
      'href',
      '/purchases/bills/bill-1'
    );
  });

  it('skips the bill row for an advance that goes only through a payment request', () => {
    renderCard(state({ mode: 'REQUEST', canCreateBill: false }));

    expect(screen.getByText('Nominal DP diajukan')).toBeInTheDocument();
    expect(screen.queryByText('Faktur DP')).not.toBeInTheDocument();
    expect(screen.getByText('Payment request DP')).toBeInTheDocument();
  });

  it('shows every request and offers cancellation only for an eligible unpaid DP', () => {
    render(
      <MemoryRouter>
        <OrderAdvanceCard
          advance={state({
            mode: 'REQUEST',
            paymentRequests: [
              { id: 'r1', number: 'PR/1', status: 'APPROVED' },
              { id: 'r2', number: 'PR/2', status: 'PAID' },
              { id: 'r3', number: 'PR/3', status: 'CANCELLED' },
            ],
          })}
          orderId="po1"
          canCancelAdvancePermission
          onCancelAdvance={() => Promise.resolve()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'PR/1' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'PR/2' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'PR/3' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Batalkan DP' })).toHaveLength(1);
  });

  it('hides DP cancellation without permission or when the order has bill history', () => {
    const advance = state({
      mode: 'REQUEST',
      paymentRequests: [{ id: 'r1', number: 'PR/1', status: 'APPROVED' }],
    });
    const { rerender } = render(
      <MemoryRouter>
        <OrderAdvanceCard
          advance={advance}
          orderId="po1"
          canCancelAdvancePermission={false}
          onCancelAdvance={() => Promise.resolve()}
        />
      </MemoryRouter>
    );
    expect(screen.queryByRole('button', { name: 'Batalkan DP' })).not.toBeInTheDocument();
    expect(screen.getByText(/tidak memiliki akses untuk membatalkan DP/i)).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <OrderAdvanceCard
          advance={{
            ...advance,
            bills: [{ id: 'bill-1', number: 'B/1', status: 'VOID' }],
          }}
          orderId="po1"
          canCancelAdvancePermission
          onCancelAdvance={() => Promise.resolve()}
        />
      </MemoryRouter>
    );
    expect(screen.queryByRole('button', { name: 'Batalkan DP' })).not.toBeInTheDocument();
  });

  it('shows DP cancellation when billed is the default flag and there is no bill history', () => {
    render(
      <MemoryRouter>
        <OrderAdvanceCard
          advance={state({
            mode: 'REQUEST',
            billed: true,
            paymentRequests: [{ id: 'r1', number: 'PR/1', status: 'DRAFT' }],
          })}
          orderId="po1"
          canCancelAdvancePermission
          onCancelAdvance={() => Promise.resolve()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Batalkan DP' })).toBeInTheDocument();
  });

  it('requires a nonblank reason and trims it before cancelling', async () => {
    const onCancelAdvance = vi.fn().mockResolvedValue({});
    render(
      <MemoryRouter>
        <OrderAdvanceCard
          advance={state({
            mode: 'REQUEST',
            paymentRequests: [{ id: 'r1', number: 'PR/1', status: 'APPROVED' }],
          })}
          orderId="po1"
          canCancelAdvancePermission
          onCancelAdvance={onCancelAdvance}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Batalkan DP' }));
    const dialog = await screen.findByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Batalkan DP' });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Alasan pembatalan' }), {
      target: { value: '  x  ' },
    });
    expect(confirm).toBeEnabled();
    await act(async () => {
      fireEvent.click(confirm as HTMLButtonElement);
      await Promise.resolve();
    });

    expect(onCancelAdvance).toHaveBeenCalledWith('r1', 'x');
  });
});
