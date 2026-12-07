import { render, screen } from '@test-utils';
import { MemoryRouter } from 'react-router-dom';
import type { PaymentRequest } from '@/module/purchases/domain/paymentRequest';
import { PaymentRequestList } from './PaymentRequestList';

const mocks = vi.hoisted(() => ({
  usePaymentRequests: vi.fn(),
  usePurchaseAccess: vi.fn(),
}));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  usePaymentRequests: mocks.usePaymentRequests,
}));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseAccess', () => ({
  usePurchaseAccess: mocks.usePurchaseAccess,
}));

const request = {
  id: 'pr-1',
  number: 'PR/2026/12/0001',
  date: '2026-12-07',
  status: 'APPROVED',
  statusLabel: 'Disetujui',
  kind: 'SETTLEMENT',
  kindLabel: 'Pelunasan faktur',
  vendor: { id: 'vendor-1', name: 'PT Contoh' },
  isMultiVendor: false,
  vendorTotals: [],
  amount: 1_000_000,
  paymentStages: [],
  dueDate: null,
  paymentSchedule: '2026-12-10',
  depositAccountId: 'account-1',
  depositAccount: { id: 'account-1', name: 'BCA Kuningan', accountNumber: '1234567890' },
  fundingTransferJournalIds: [],
  funding: null,
  fundingTransferRefs: [],
  order: null,
  items: [],
  advanceAccountId: null,
  advanceAppliedAmount: 0,
  voucher: null,
  cancelReason: null,
  approval: { entries: [], plan: [], rejectionReason: null },
} as unknown as PaymentRequest;

describe('PaymentRequestList', () => {
  beforeEach(() => {
    mocks.usePaymentRequests.mockReturnValue({
      data: { items: [request], totalPages: 1, totalResults: 1, summary: undefined },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.usePurchaseAccess.mockReturnValue({ can: () => false });
  });

  it('shows the payment schedule in its own column and the selected funding account below it', () => {
    render(
      <MemoryRouter>
        <PaymentRequestList />
      </MemoryRouter>
    );

    const scheduleHeader = screen.getByRole('columnheader', { name: 'Jadwal bayar' });
    expect(scheduleHeader).toBeInTheDocument();
    expect(screen.getByText('10 Des 2026')).toBeInTheDocument();
    expect(screen.getByText(/Sumber dana 1234567890 · BCA Kuningan/)).toBeInTheDocument();
  });
});
