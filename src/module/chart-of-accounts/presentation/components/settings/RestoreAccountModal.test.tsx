import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { setLanguage } from '@/i18n';
import { RestoreAccountModal } from './RestoreAccountModal';

const getJournalCount = vi.hoisted(() => vi.fn());
const resetAccounts = vi.hoisted(() => vi.fn());

vi.mock('../../../infrastructure/accountSettingApi', () => ({
  getAccountResetJournalCount: getJournalCount,
}));
vi.mock('../../hooks/useAccountSettings', () => ({
  useAccountSettings: () => ({ resetAccounts, isResetting: false }),
}));

const showModal = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <RestoreAccountModal opened onClose={vi.fn()} />
      </MantineProvider>
    </QueryClientProvider>
  );
};

describe('RestoreAccountModal', () => {
  afterEach(() => {
    vi.clearAllMocks();
    setLanguage('id');
  });

  it('blocks reset and explains the reason when journals exist', async () => {
    getJournalCount.mockResolvedValue(9);
    showModal();

    expect(await screen.findByText(/9 transaksi jurnal/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('button', { name: 'Atur Ulang Sekarang' })).toBeDisabled();
    expect(resetAccounts).not.toHaveBeenCalled();
  });

  it('allows reset only after a zero-journal check and confirmation', async () => {
    getJournalCount.mockResolvedValue(0);
    showModal();

    const button = screen.getByRole('button', { name: 'Atur Ulang Sekarang' });
    expect(button).toBeDisabled();
    await waitFor(() => expect(getJournalCount).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('checkbox'));
    await waitFor(() => expect(button).toBeEnabled());
  });

  it('keeps reset disabled when journal status cannot be checked', async () => {
    getJournalCount.mockRejectedValue(new Error('unavailable'));
    showModal();

    expect(await screen.findByText(/Status jurnal belum dapat diperiksa/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('button', { name: 'Atur Ulang Sekarang' })).toBeDisabled();
  });
});
