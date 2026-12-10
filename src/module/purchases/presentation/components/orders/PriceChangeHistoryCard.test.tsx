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
  it('shows the price change and leaves approval decisions to the decision log', () => {
    render(<PriceChangeHistoryCard history={[history]} />);

    expect(screen.getByText('Riwayat perubahan harga')).toBeInTheDocument();
    expect(screen.getByText('Perubahan harga pada item pesanan ini')).toBeInTheDocument();
    expect(screen.getByText('Perubahan harga vendor')).toBeInTheDocument();
    expect(screen.getByText('Perangkat')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Perubahan harga/unit' })).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Kuantitas belum ditagih' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: 'Rp 250.000' })).toHaveLength(2);
    expect(screen.getByRole('cell', { name: '3' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: '9' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Chief Finance/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Building Manager/)).not.toBeInTheDocument();
    expect(screen.queryByText('Harga disesuaikan')).not.toBeInTheDocument();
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

  it('leaves rejection decisions to the decision log', () => {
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

    expect(screen.queryByText('Harga belum disetujui')).not.toBeInTheDocument();
    expect(screen.queryByText('Alasan penolakan')).not.toBeInTheDocument();
  });
});
