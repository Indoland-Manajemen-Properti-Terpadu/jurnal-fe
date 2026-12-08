import { render, screen, userEvent } from '@test-utils';
import type { PayablesAging } from '@/module/purchases/domain/purchaseDocuments';
import { useVendorCredits } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { PayablesTable } from './PayablesTable';

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useVendorCredits: vi.fn(),
}));

const data: PayablesAging = {
  asOf: '2026-12-04',
  precision: 0,
  rows: [
    {
      vendorId: 'vendor-1',
      vendorName: 'PT Contoh',
      billCount: 2,
      totalRemaining: 1_500,
      current: 1_000,
      days1to30: 500,
      days31to60: 0,
      days61to90: 0,
      over90: 0,
    },
  ],
  totals: {
    billCount: 2,
    totalRemaining: 1_500,
    current: 1_000,
    days1to30: 500,
    days31to60: 0,
    days61to90: 0,
    over90: 0,
  },
};

describe('PayablesTable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useVendorCredits).mockReturnValue({
      data: { lines: [], total: 250 },
      isLoading: false,
      isError: false,
    } as never);
  });

  it('opens the selected vendor and shows its available credit', async () => {
    const onSelectVendor = vi.fn();
    render(
      <PayablesTable
        data={data}
        rows={data.rows}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        page={1}
        pageCount={1}
        total={1}
        onPageChange={vi.fn()}
        onSelectVendor={onSelectVendor}
      />
    );

    await userEvent.click(screen.getByRole('row', { name: 'PT Contoh' }));
    expect(onSelectVendor).toHaveBeenCalledWith('vendor-1');
    expect(screen.getByText(/250/)).toBeInTheDocument();
  });

  it('keeps the action menu independent of the row click', async () => {
    const onSelectVendor = vi.fn();
    render(
      <PayablesTable
        data={data}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onSelectVendor={onSelectVendor}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Aksi PT Contoh' }));
    expect(onSelectVendor).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Lihat faktur' }));
    expect(onSelectVendor).toHaveBeenCalledOnce();
  });
});
