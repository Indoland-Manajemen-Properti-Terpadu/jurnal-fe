import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@test-utils';
import type { PaymentRequest } from '@/module/purchases/domain/paymentRequest';
import type { DocumentRef } from '@/module/purchases/domain/purchaseDocuments';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { BillPaymentsCard } from './BillPaymentsCard';

const { usePaymentRequestMock } = vi.hoisted(() => ({ usePaymentRequestMock: vi.fn() }));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  usePaymentRequest: usePaymentRequestMock,
}));

const refs: DocumentRef[] = [{ id: 'pr-1', number: 'PR/2026/08/0010', status: 'PAID' }];

const paidRequest = {
  kind: 'SETTLEMENT',
  kindLabel: 'Pelunasan',
  status: 'PAID',
  statusLabel: 'Dibayar',
  items: [{ bill: { id: 'bill-1' }, amount: 4_551_000 }],
} as unknown as PaymentRequest;

describe('BillPaymentsCard', () => {
  beforeEach(() => {
    usePaymentRequestMock.mockReset();
  });

  it('shows linked payment requests in a table without an action column', () => {
    usePaymentRequestMock.mockReturnValue({ data: paidRequest });

    render(
      <MemoryRouter>
        <BillPaymentsCard billId="bill-1" paymentRequests={refs} canReadPaymentRequests />
      </MemoryRouter>
    );

    expect(screen.getByText('Pembayaran')).toBeInTheDocument();
    expect(screen.getByText('1 dokumen')).toHaveClass('mantine-Text-root');
    expect(screen.getByRole('columnheader', { name: 'Nomor' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Jenis' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Nominal' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Aksi' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'PR/2026/08/0010' })).toBeInTheDocument();
    expect(screen.getByText('Pelunasan')).toBeInTheDocument();
    expect(screen.getByText('Dibayar')).toBeInTheDocument();
    expect(screen.getByText(/4\.551\.000/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('does not show an amount while the payment request is awaiting approval', () => {
    usePaymentRequestMock.mockReturnValue({
      data: {
        ...paidRequest,
        status: 'PENDING_APPROVAL',
        statusLabel: 'Menunggu persetujuan',
      },
    });

    render(
      <MemoryRouter>
        <BillPaymentsCard billId="bill-1" paymentRequests={refs} canReadPaymentRequests />
      </MemoryRouter>
    );

    expect(screen.queryByText(formatAmount(4_551_000))).not.toBeInTheDocument();
  });
});
