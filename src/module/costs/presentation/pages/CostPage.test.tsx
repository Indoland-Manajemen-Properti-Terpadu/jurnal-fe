import { act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';
import { render, screen } from '@test-utils';
import { useI18nStore } from '@/i18n/store';
import CostPage from './CostPage';

vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/module/user-management', () => ({
  useMyGrants: () => ({
    isReady: true,
    grants: { isSuperAdmin: false },
    can: () => true,
  }),
}));

vi.mock('@/module/costs/presentation/hooks/useCostQueries', () => ({
  useExpenseTags: () => ({
    data: [],
    isLoading: false,
    isError: false,
  }),
  useExpenseActionItems: () => ({
    data: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useExpenses: () => ({
    data: { items: [], totalPages: 1, totalResults: 0 },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

const renderPage = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <CostPage />
      </MemoryRouter>
    </QueryClientProvider>
  );

describe('<CostPage />', () => {
  afterEach(() => act(() => useI18nStore.getState().setLanguage('id')));

  it('shows the Indonesian title by default', () => {
    renderPage();

    expect(screen.getAllByText('Biaya').length).toBeGreaterThan(0);
  });

  it('shows the English title after switching language', () => {
    act(() => useI18nStore.getState().setLanguage('en'));
    renderPage();

    expect(screen.getAllByText('Expenses').length).toBeGreaterThan(0);
  });
});
