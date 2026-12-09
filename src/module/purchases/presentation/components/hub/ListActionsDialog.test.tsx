import { render, screen } from '@test-utils';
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
    ['payments', 'paymentRequest'],
  ] as const)('uses only %s actions on its list', (tab, targetType) => {
    render(<ListActionsDialog tab={tab} />);

    expect(useDashboardActions).toHaveBeenCalledWith(true, targetType);
    expect(screen.getByRole('button', { name: /Perlu tindakan/ })).toHaveTextContent(
      targetType === 'purchaseBill' ? '14' : '2'
    );
  });

  it('does not fetch a global queue for returns, which have no action button', () => {
    render(<ListActionsDialog tab="returns" />);

    expect(useDashboardActions).toHaveBeenCalledWith(false, undefined);
    expect(screen.queryByRole('button', { name: /Perlu tindakan/ })).not.toBeInTheDocument();
  });
});
