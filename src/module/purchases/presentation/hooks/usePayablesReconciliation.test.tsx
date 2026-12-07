import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { trialBalanceApi } from '@/module/reports';
import { useMyGrants } from '@/module/user-management';
import { usePayablesReconciliation } from './usePayablesReconciliation';

vi.mock('@/module/reports', () => ({
  trialBalanceApi: { getReport: vi.fn() },
  TRIAL_BALANCE_MENU_ID: 'JP-GL-TB',
}));
vi.mock('@/module/user-management', () => ({
  useMyGrants: vi.fn(),
}));

const makeGrants = (canReadTrialBalance: boolean) =>
  ({
    grants: { isSuperAdmin: false, permissions: [] },
    isLoading: false,
    isError: false,
    isReady: true,
    canRead: vi.fn(() => canReadTrialBalance),
    can: vi.fn(() => canReadTrialBalance),
    canUsers: vi.fn(() => false),
    canRoles: vi.fn(() => false),
  }) as ReturnType<typeof useMyGrants>;

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
};

describe('usePayablesReconciliation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useMyGrants).mockReturnValue(makeGrants(true));
    vi.mocked(trialBalanceApi.getReport).mockResolvedValue({} as never);
  });

  it('loads the authorized year-to-date balance through the shared trial balance API', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => usePayablesReconciliation('2026-12-04', true), { wrapper });

    await waitFor(() => expect(trialBalanceApi.getReport).toHaveBeenCalledTimes(1));
    expect(trialBalanceApi.getReport).toHaveBeenCalledWith(
      { startDate: '2026-01-01', endDate: '2026-12-04' },
      { fallbackMessage: expect.any(String), allAccounts: true }
    );
    expect(result.current.allowed).toBe(true);
  });

  it('does not request the general ledger without the trial balance permission', () => {
    vi.mocked(useMyGrants).mockReturnValue(makeGrants(false));
    const { wrapper } = setup();

    renderHook(() => usePayablesReconciliation('2026-12-04', true), { wrapper });

    expect(trialBalanceApi.getReport).not.toHaveBeenCalled();
  });
});
