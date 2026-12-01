import { act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { render, screen } from '@test-utils';
import { useI18nStore } from '@/i18n/store';
import type { Budget } from '../../domain/budget';
import BudgetPlanningPage from './BudgetPlanningPage';

const testState = vi.hoisted(() => ({ budget: null as Budget | null }));

vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/module/user-management', () => ({
  useMyGrants: () => ({ can: () => true, isReady: true }),
}));
vi.mock('../hooks/useBudgets', () => ({
  useBudgets: () => ({
    data: testState.budget ? [testState.budget] : [],
    isLoading: false,
    isError: false,
  }),
  useBudget: () => ({ data: testState.budget ?? undefined, isLoading: false, isError: false }),
  useBudgetAccounts: () => ({
    data: {
      accounts: [
        { id: 'a1', name: 'Iklan', accountNumber: '6-1', categoryID: 'BOP' },
        { id: 'a2', name: 'Listrik', accountNumber: '6-2', categoryID: 'BOP' },
      ],
      precision: 2,
    },
    isError: false,
  }),
  useSaveBudget: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useBudgetEvidence: () => ({ data: undefined, isLoading: false, isError: false }),
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <BudgetPlanningPage />
    </MemoryRouter>
  );

describe('<BudgetPlanningPage />', () => {
  afterEach(() => {
    testState.budget = null;
    act(() => useI18nStore.getState().setLanguage('id'));
  });

  it('opens a new annual budget form', async () => {
    renderPage();
    expect(screen.getByText('Belum ada anggaran untuk tahun ini.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buat anggaran' }));
    expect(screen.getByLabelText(/Nama anggaran/)).toBeInTheDocument();
    expect(screen.getByText('Rencana per akun dan bulan')).toBeInTheDocument();
  });

  it('uses English copy when the language changes', () => {
    act(() => useI18nStore.getState().setLanguage('en'));
    renderPage();
    expect(screen.getByRole('heading', { name: 'Budgeting' })).toBeInTheDocument();
  });

  it('keeps the report visible when a row has an invalid month', async () => {
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      revision: 1,
      updatedAt: '',
      precision: 2,
      lines: [],
      history: [],
      rows: [
        {
          account: 'a1',
          accountNumber: '6-1',
          accountName: 'Iklan',
          categoryID: 'BOP',
          month: 0,
          planned: 100,
          actual: 50,
          variance: 50,
          utilizationPercent: 50,
          warning: false,
        },
      ],
    };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Lihat rincian bulanan Iklan' }));
    expect(screen.getByText('Bulan tidak valid')).toBeInTheDocument();
    expect(screen.getByText('Operasional')).toBeInTheDocument();
  });

  it('shows each account once and opens its monthly details', async () => {
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      revision: 1,
      updatedAt: '',
      precision: 2,
      lines: [],
      history: [],
      rows: ['a1', 'a2'].flatMap((account, index) =>
        Array.from({ length: 12 }, (_, month) => ({
          account,
          accountNumber: `6-${index + 1}`,
          accountName: index === 0 ? 'Iklan' : 'Listrik',
          categoryID: 'BOP',
          month: month + 1,
          planned: 100,
          actual: 0,
          variance: 100,
          utilizationPercent: 0,
          warning: false,
        }))
      ),
    };
    renderPage();
    expect(screen.getByText(/2 akun dianggarkan/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Lihat rincian bulanan/ })).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Lihat rincian bulanan Iklan' }));
    expect(screen.getAllByText('Januari').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Desember').length).toBeGreaterThan(0);
  });
});
