import { fireEvent, render, screen } from '@test-utils';
import { ListActionsDialog } from '@/module/purchases/presentation/components/hub/ListActionsDialog';

const { useDashboardActions } = vi.hoisted(() => ({ useDashboardActions: vi.fn() }));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => vi.fn() };
});
vi.mock('@/module/purchases/presentation/hooks/useDashboard', () => ({ useDashboardActions }));

describe('ListActionsDialog', () => {
  beforeEach(() => {
    useDashboardActions.mockImplementation((_enabled, targetType) => ({
      data: { total: targetType === 'purchaseBill' ? 14 : 2, late: 0, items: [] },
      isLoading: false,
      isError: false,
    }));
  });

  it.each([
    ['requests', 'purchaseRequest'],
    ['orders', 'purchaseOrder'],
    ['receipts', 'goodsReceipt'],
    ['bills', 'purchaseBill'],
  ] as const)('uses only %s actions on its list', (tab, targetType) => {
    render(<ListActionsDialog tab={tab} />);

    expect(useDashboardActions).toHaveBeenCalledWith(true, targetType);
    expect(screen.getByRole('button', { name: /Perlu tindakan/ })).toHaveTextContent(
      targetType === 'purchaseBill' ? '14' : '2'
    );
  });

  it('shows payment requests and payment vouchers together, excluding other actions', async () => {
    useDashboardActions.mockReturnValue({
      data: {
        total: 3,
        late: 1,
        items: [
          {
            key: 'pr-1',
            title: 'Approval Payment Request',
            subtitle: 'PR/2026/12/0001 · Vendor',
            cta: 'Tinjau',
            target: { type: 'paymentRequest', id: 'pr-1' },
            waiting: 1,
            late: 0,
            due: null,
            severity: 'ok',
          },
          {
            key: 'pv-1',
            title: 'Catat pembayaran',
            subtitle: 'PV/2026/12/0001 · Vendor',
            cta: 'Bayar',
            target: { type: 'purchasePayment', id: 'pv-1' },
            waiting: 4,
            late: 2,
            due: null,
            severity: 'warn',
          },
          {
            key: 'bill-1',
            title: 'Tagihan tertunda',
            subtitle: 'BILL/2026/12/0001 · Vendor',
            cta: 'Buka',
            target: { type: 'purchaseBill', id: 'bill-1' },
            waiting: 1,
            late: 0,
            due: null,
            severity: 'ok',
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(<ListActionsDialog tab="payments" />);

    expect(useDashboardActions).toHaveBeenCalledWith(true, undefined);
    expect(screen.getByRole('button', { name: /Perlu tindakan/ })).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: /Perlu tindakan/ }));
    expect(await screen.findByText('PR/2026/12/0001')).toBeInTheDocument();
    expect(screen.getByText('PV/2026/12/0001')).toBeInTheDocument();
    expect(screen.queryByText('BILL/2026/12/0001')).not.toBeInTheDocument();
  });

  it('does not fetch a global queue for returns, which have no action button', () => {
    render(<ListActionsDialog tab="returns" />);

    expect(useDashboardActions).toHaveBeenCalledWith(false, undefined);
    expect(screen.queryByRole('button', { name: /Perlu tindakan/ })).not.toBeInTheDocument();
  });
});
