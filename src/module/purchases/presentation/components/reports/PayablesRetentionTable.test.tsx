import { render, screen } from '@test-utils';
import { MemoryRouter } from 'react-router-dom';
import type { RetentionRow } from '@/module/purchases/domain/retention';
import { PayablesRetentionTable } from './PayablesRetentionTable';

const row: RetentionRow = {
  purchaseOrderId: 'order-1',
  number: 'SPK/2026/0012',
  vendorName: 'PT Contoh',
  isService: true,
  status: 'MAINTENANCE',
  percent: 5,
  maintenanceDuration: 12,
  maintenanceUnit: 'month',
  total: 1_000_000,
  held: 50_000,
  released: 10_000,
  balance: 40_000,
  state: 'HELD',
  stateLabel: 'Ditahan',
  maintenanceFrom: '2026-01-01',
  releasableFrom: '2027-01-01',
  reminderDate: '2026-12-02',
  daysLeft: 28,
  releaseBillId: null,
};

describe('PayablesRetentionTable', () => {
  it('shows the retention balance and links back to its purchase order', () => {
    render(
      <MemoryRouter>
        <PayablesRetentionTable
          rows={[row]}
          isLoading={false}
          isError={false}
          onRetry={vi.fn()}
          canReadOrders
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'SPK/2026/0012' })).toHaveAttribute(
      'href',
      '/purchases/orders/order-1'
    );
    expect(screen.getByText(/40\.000/)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Pesanan' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Sisa Retensi' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Pelepasan' })).toBeInTheDocument();
    expect(screen.getAllByText('Ditahan')).toHaveLength(2);
    expect(screen.getByText('Retensi 5%')).toBeInTheDocument();
  });
});
