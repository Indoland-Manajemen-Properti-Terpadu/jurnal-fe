import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { render, screen } from '@test-utils';
import type { Budget } from '../../domain/budget';
import { BudgetAccountReport } from './BudgetAccountReport';

vi.mock('./BudgetEvidenceDrawer', () => ({ BudgetEvidenceDrawer: () => null }));
vi.mock('../hooks/useBudgets', () => ({ useBudgetEvidenceForMonths: () => [] }));

const months = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
].map((label, index) => ({ value: String(index + 1), label }));

const budget: Budget = {
  id: 'budget-2026',
  year: 2026,
  name: 'Anggaran uji',
  status: 'APPROVED',
  note: '',
  rejectionReason: '',
  approvalStage: null,
  approvalPlan: [],
  pendingApprovers: [],
  canDecide: false,
  canEdit: true,
  approvedVersion: null,
  revision: 1,
  updatedAt: '2026-11-11T00:00:00.000Z',
  precision: 2,
  lines: [],
  history: [],
  rows: [
    {
      account: 'revenue-1',
      accountNumber: '4-10001',
      accountName: 'Pendapatan IPL',
      categoryID: 'PDP',
      month: 1,
      planned: 100,
      actual: 120,
      variance: 20,
      utilizationPercent: 120,
      warning: false,
      condition: 'ON_TRACK',
    },
    {
      account: 'expense-1',
      accountNumber: '6-10001',
      accountName: 'Beban Karyawan',
      categoryID: 'BOP',
      month: 1,
      planned: 50,
      actual: 65,
      variance: -15,
      utilizationPercent: 130,
      warning: true,
      condition: 'OVER_BUDGET',
    },
  ],
};

describe('<BudgetAccountReport />', () => {
  it('renders the reference summaries and opens a month from the monthly comparison', async () => {
    const user = userEvent.setup();
    render(
      <BudgetAccountReport
        budget={budget}
        months={months}
        monthLabel={(value) => months[value - 1]?.label ?? 'Bulan tidak valid'}
        money={(value) => `Rp ${value}`}
      />
    );

    expect(screen.getByText('Ringkasan anggaran')).toBeInTheDocument();
    expect(screen.getByText('Laba kotor')).toBeInTheDocument();
    expect(screen.getByText('Rincian per akun')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Per bulan' }));
    expect(screen.getByText('Perbandingan bulanan')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lihat rincian akun Januari 2026' }));

    expect(screen.getByRole('tab', { name: 'Per akun' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByText('Januari 2026')).toHaveLength(2);
    expect(screen.getByText('Pendapatan usaha')).toBeInTheDocument();
  });

  it('filters account rows to accounts requiring attention', async () => {
    const user = userEvent.setup();
    render(
      <BudgetAccountReport
        budget={budget}
        months={months}
        monthLabel={(value) => months[value - 1]?.label ?? 'Bulan tidak valid'}
        money={(value) => `Rp ${value}`}
      />
    );

    await user.click(screen.getByRole('radio', { name: 'Perlu perhatian' }));

    expect(screen.getByText('Beban Karyawan')).toBeInTheDocument();
    expect(screen.queryByText('Pendapatan IPL')).not.toBeInTheDocument();
  });

  it('opens account details in a side drawer when the account is selected', async () => {
    const user = userEvent.setup();
    render(
      <BudgetAccountReport
        budget={budget}
        months={months}
        monthLabel={(value) => months[value - 1]?.label ?? 'Bulan tidak valid'}
        money={(value) => `Rp ${value}`}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Buka rincian 4-10001 Pendapatan IPL' }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Akun 4-10001 Pendapatan IPL/ })
    ).toBeInTheDocument();
    expect(screen.getByText('Rincian per bulan')).toBeInTheDocument();
  });
});
