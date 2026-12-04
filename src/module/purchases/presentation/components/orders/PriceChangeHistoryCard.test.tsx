import { render, screen } from '@test-utils';
import type { PriceChangeRequest } from '@/module/purchases/domain/purchasePriceChanges';
import { PriceChangeHistoryCard } from './PriceChangeHistoryCard';

const history: PriceChangeRequest = {
  id: 'change-1',
  status: 'APPROVED',
  purchaseOrderId: 'order-1',
  purchaseOrderNumber: 'PO-001',
  reason: 'Perubahan harga vendor',
  vendorInvoiceNumber: 'INV-001',
  vendorInvoiceTotal: 1_250_000,
  items: [
    {
      purchaseOrderItemId: 'line-1',
      description: 'Perangkat',
      oldUnitPrice: 1_000_000,
      newUnitPrice: 1_250_000,
      unitPriceDelta: 250_000,
      unbilledQty: 3,
      unbilledReceivedQty: 9,
      unbilledAmountImpact: 250_000,
    },
  ],
  plan: [],
  entries: [
    {
      level: 0,
      roleId: 'CHIEF_FINANCE',
      roleName: 'Chief Finance',
      byId: 'user-2',
      at: '2026-12-02T02:00:00.000Z',
      note: 'Harga disesuaikan',
    },
    {
      level: 1,
      roleId: 'BUILDING_MANAGER',
      roleName: 'Building Manager',
      byId: 'user-3',
      at: '2026-12-03T04:30:00.000Z',
      note: 'Sesuai hasil pemeriksaan',
    },
  ],
  pending: [],
  canDecide: false,
  rejectionReason: null,
  rejectedAt: null,
  approvalStage: null,
  createdAt: '2026-12-02T00:00:00.000Z',
  submittedAt: '2026-12-02T01:00:00.000Z',
};

describe('PriceChangeHistoryCard', () => {
  it('shows the server delta, unbilled quantity and every approval decision with its timestamp', () => {
    render(<PriceChangeHistoryCard history={[history]} />);

    expect(screen.getByText('Riwayat perubahan harga')).toBeInTheDocument();
    expect(screen.getByText('Perubahan harga vendor')).toBeInTheDocument();
    expect(screen.getByText('Perangkat')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Perubahan harga/unit' })).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Kuantitas belum ditagih' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: 'Rp 250.000' })).toHaveLength(2);
    expect(screen.getByRole('cell', { name: '3' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: '9' })).not.toBeInTheDocument();
    expect(screen.getByText(/Chief Finance/)).toBeInTheDocument();
    expect(screen.getByText(/Building Manager/)).toBeInTheDocument();
    expect(screen.getAllByText(/Keputusan: Disetujui/)).toHaveLength(2);
    expect(screen.getAllByText(/, \d{1,2}:\d{2}$/)).toHaveLength(2);
    expect(screen.getByText('Harga disesuaikan')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Setujui' })).not.toBeInTheDocument();
  });

  it('renders no empty history card', () => {
    render(<PriceChangeHistoryCard history={[]} />);
    expect(screen.queryByText('Riwayat perubahan harga')).not.toBeInTheDocument();
  });

  it('omits the active request already shown in the approval card', () => {
    render(
      <PriceChangeHistoryCard
        history={[
          { ...history, id: 'change-2', status: 'PENDING_APPROVAL', reason: 'Masih diproses' },
          history,
        ]}
        activeRequestId="change-2"
      />
    );

    expect(screen.getByText('Perubahan harga vendor')).toBeInTheDocument();
    expect(screen.queryByText('Masih diproses')).not.toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('shows the rejection reason and rejection timestamp for a rejected request', () => {
    render(
      <PriceChangeHistoryCard
        history={[
          {
            ...history,
            status: 'REJECTED',
            entries: [],
            rejectionReason: 'Harga belum disetujui',
            rejectedAt: '2026-12-02T03:45:00.000Z',
          },
        ]}
      />
    );

    expect(screen.getByText('Alasan penolakan')).toBeInTheDocument();
    expect(screen.getByText('Harga belum disetujui')).toBeInTheDocument();
    expect(screen.getByText('Waktu penolakan')).toBeInTheDocument();
    expect(screen.getByText(/\d{1,2} \w{3} 2026, \d{1,2}:\d{2}/)).toBeInTheDocument();
  });
});
