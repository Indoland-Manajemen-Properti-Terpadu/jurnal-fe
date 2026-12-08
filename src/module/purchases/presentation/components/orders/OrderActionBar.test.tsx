import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@test-utils';
import type { OrderAdvanceState, PurchaseOrder } from '@/module/purchases/domain/purchaseDocuments';
import { OrderActionBar } from './OrderActionBar';

const mutations = vi.hoisted(() => ({ send: vi.fn(), cancelAdvance: vi.fn() }));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseAccess', () => ({
  usePurchaseAccess: () => ({ can: () => true, canRead: () => true, isLoading: false }),
}));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseMutations', () => ({
  useCloseOrder: () => ({ mutate: vi.fn(), isPending: false }),
  useVoidOrder: () => ({ mutate: vi.fn(), isPending: false }),
  useCancelOrderAdvance: () => ({ mutate: mutations.cancelAdvance, isPending: false }),
  useUpdateOrder: () => ({ mutate: vi.fn(), isPending: false }),
  useSendOrder: () => ({ mutate: mutations.send, reset: vi.fn(), isPending: false }),
}));

const advance = (overrides: Partial<OrderAdvanceState> = {}): OrderAdvanceState => ({
  mode: 'BILL',
  amount: 100,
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
  receiptBlockReason: 'Bayar faktur DP dulu',
  bills: [],
  paymentRequests: [],
  paymentVouchers: [],
  ...overrides,
});

const CurrentPath = () => <span data-testid="current-path">{useLocation().search}</span>;

const renderBar = (state: OrderAdvanceState | null, cancellationStatus: string | null = null) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <CurrentPath />
        <OrderActionBar
          order={
            {
              id: 'po1',
              number: 'SPK/2026/11/0005',
              documentLabel: 'SPK',
              status: 'WAITING_RECEIPT',
              withReceipt: true,
              billedAmount: 0,
              payableAmount: 100,
              advance: { available: 0 },
              advanceState: state,
              advanceCancellationApproval: cancellationStatus
                ? {
                    status: cancellationStatus,
                    reason: 'Tidak jadi DP',
                    requestedAt: null,
                    requestedBy: null,
                    approval: {
                      plan: [],
                      entries: [],
                      pending: [],
                      canDecide: false,
                      rejectionReason: null,
                      rejectedAt: null,
                    },
                  }
                : null,
              date: '2026-11-24',
              expectedDate: null,
              memo: '',
              deliveryAddress: '',
              warehouse: null,
              vendor: { id: 'vendor1', name: 'PT Vendor Uji' },
              vendorEmails: [],
              sent: { byEmail: false, to: '', cc: [], note: '' },
              items: [{ billOnly: false, quantity: 10, receivedQty: 0, billedQty: 0 }],
            } as unknown as PurchaseOrder
          }
        />
      </MemoryRouter>
    </QueryClientProvider>
  );

describe('OrderActionBar and the advance', () => {
  it('does not offer receipt while the advance invoice is unpaid', () => {
    renderBar(advance());

    expect(screen.queryByRole('button', { name: 'Catat Penerimaan' })).not.toBeInTheDocument();
  });

  it('lets a receipt be recorded once the advance allows it', () => {
    renderBar(advance({ receiptAllowed: true, receiptBlockReason: null }));

    expect(screen.getByRole('button', { name: 'Catat Penerimaan' })).toBeEnabled();
  });

  it('lets a receipt be recorded for an order with no advance', () => {
    renderBar(null);

    expect(screen.getByRole('button', { name: 'Catat Penerimaan' })).toBeEnabled();
  });

  it('offers "Catat faktur DP" only while the service says the advance bill can be made', () => {
    const { unmount } = renderBar(advance());
    fireEvent.click(screen.getByRole('button', { name: 'Catat Faktur DP' }));
    expect(screen.getByTestId('current-path')).toHaveTextContent('?order=po1&advance=1');
    unmount();

    renderBar(advance({ canCreateBill: false }));
    expect(screen.queryByRole('button', { name: 'Catat Faktur DP' })).not.toBeInTheDocument();
  });

  it('offers PO-level DP cancellation when there is no active advance invoice', async () => {
    renderBar(advance());

    fireEvent.click(screen.getByRole('button', { name: 'Aksi Lainnya' }));

    expect(await screen.findByRole('menuitem', { name: 'Batalkan DP' })).toBeInTheDocument();
  });

  it('offers PO-level DP cancellation after its invoice is voided', async () => {
    renderBar(advance({ bills: [{ id: 'bill-1', number: 'FKT/1', status: 'VOID' }] }));

    fireEvent.click(screen.getByRole('button', { name: 'Aksi Lainnya' }));

    expect(await screen.findByRole('menuitem', { name: 'Batalkan DP' })).toBeInTheDocument();
  });

  it('shows why PO-level DP cancellation is unavailable while an advance invoice is active', async () => {
    renderBar(advance({ bills: [{ id: 'bill-1', number: 'FKT/1', status: 'VERIFIED' }] }));

    fireEvent.click(screen.getByRole('button', { name: 'Aksi Lainnya' }));

    await screen.findByRole('menu');
    expect(screen.getByText('Batalkan DP').closest('button')).toHaveAttribute('data-disabled');
    expect(screen.getByText('Batalkan faktur DP terlebih dahulu.')).toBeInTheDocument();
  });

  it('keeps PO-level DP cancellation unavailable while its approval is pending', async () => {
    renderBar(advance(), 'PENDING_APPROVAL');

    fireEvent.click(screen.getByRole('button', { name: 'Aksi Lainnya' }));

    expect(await screen.findByRole('menuitem', { name: 'Batalkan DP' })).toHaveAttribute(
      'data-disabled'
    );
    expect(screen.getByText('Menunggu persetujuan')).toBeInTheDocument();
  });

  it('asks for a reason and submits the PO-level advance cancellation for approval', async () => {
    mutations.cancelAdvance.mockClear();
    renderBar(advance());

    fireEvent.click(screen.getByRole('button', { name: 'Aksi Lainnya' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Batalkan DP' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(screen.getByRole('textbox', { name: 'Alasan pembatalan' }), {
      target: { value: '  Tidak jadi DP  ' },
    });
    expect(
      within(dialog).getByText(/tetap berlaku sampai seluruh tahap approval selesai/i)
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ajukan pembatalan DP' }));

    expect(mutations.cancelAdvance).toHaveBeenCalledWith(
      { orderId: 'po1', reason: 'Tidak jadi DP' },
      { onSuccess: expect.any(Function) }
    );
  });

  it('resends an existing order by email instead of only marking it as sent', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <OrderActionBar
            order={
              {
                id: 'po1',
                number: 'PO/2026/11/0011',
                documentLabel: 'PO',
                status: 'WAITING_RECEIPT',
                withReceipt: true,
                billedAmount: 0,
                payableAmount: 100,
                advance: { available: 0 },
                advanceState: null,
                date: '2026-11-24',
                expectedDate: null,
                memo: '',
                deliveryAddress: '',
                warehouse: null,
                vendor: { id: 'vendor1', name: 'PT Vendor Uji' },
                vendorEmails: ['vendor@example.com'],
                sent: { byEmail: true, to: 'vendor@example.com', cc: [], note: '' },
                items: [{ billOnly: false, quantity: 10, receivedQty: 0, billedQty: 0 }],
              } as unknown as PurchaseOrder
            }
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Kirim ulang' }));

    expect(await screen.findByLabelText('Email tujuan')).toHaveValue('vendor@example.com');
    expect(screen.queryByText('Tandai sudah dikirim')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Kirim Email' }));

    expect(mutations.send).toHaveBeenCalledWith(
      { id: 'po1', input: { sendEmail: true, to: 'vendor@example.com' } },
      { onSuccess: expect.any(Function) }
    );
  });
});
