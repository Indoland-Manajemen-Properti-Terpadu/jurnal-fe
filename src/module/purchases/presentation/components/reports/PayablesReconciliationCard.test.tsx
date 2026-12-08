import { render, screen } from '@test-utils';
import { MemoryRouter } from 'react-router-dom';
import { usePayablesReconciliation } from '@/module/purchases/presentation/hooks/usePayablesReconciliation';
import { PayablesReconciliationCard } from './PayablesReconciliationCard';

vi.mock('@/module/purchases/presentation/hooks/usePayablesReconciliation', () => ({
  usePayablesReconciliation: vi.fn(),
}));

const account = {
  accountNumber: '2-10200',
  isHead: true,
  closing: { debit: 0, credit: 1_000 },
};

const setup = () => {
  vi.mocked(usePayablesReconciliation).mockReturnValue({
    accessLoading: false,
    accessError: false,
    allowed: true,
    isLoading: false,
    isError: false,
    data: { accounts: [account] },
    refetch: vi.fn(),
  } as never);
  return render(
    <MemoryRouter>
      <PayablesReconciliationCard asOf="2026-12-04" payablesTotal={1_000} precision={0} />
    </MemoryRouter>
  );
};

describe('PayablesReconciliationCard', () => {
  it('shows a match using the liability account balance from the trial balance', () => {
    setup();

    expect(screen.getByText('Cocok')).toBeInTheDocument();
    expect(screen.getByText('Saldo buku besar (2-10200)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buka neraca saldo' })).toHaveAttribute(
      'href',
      expect.stringContaining('trial-balance')
    );
  });
});
