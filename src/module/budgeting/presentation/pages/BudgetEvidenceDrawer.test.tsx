import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { render, screen } from '@test-utils';
import type { BudgetRow } from '../../domain/budget';
import { BudgetEvidenceDrawer } from './BudgetEvidenceDrawer';

vi.mock('../hooks/useBudgets', () => ({
  useBudgetEvidence: () => ({
    isLoading: false,
    isError: false,
    data: {
      account: 'a1',
      month: 10,
      year: 2026,
      precision: 2,
      normalBalance: 'credit',
      debit: 500000,
      credit: 7500000,
      actual: 7000000,
      count: 2,
      entries: [
        {
          id: 'd1',
          transactionDate: '2026-10-15T00:00:00.000Z',
          description: 'Pendapatan IPL',
          debit: 0,
          credit: 7500000,
          journalId: 'j1',
          transactionNumber: 467,
          referenceNumber: null,
          journalStatus: 'ACTIVE',
        },
      ],
    },
  }),
}));

const row: BudgetRow = {
  account: 'a1',
  accountNumber: '4-10001',
  accountName: 'Pendapatan IPL',
  categoryID: 'PDP',
  month: 10,
  planned: 130000000,
  actual: 7000000,
  variance: -123000000,
  utilizationPercent: 5,
  warning: false,
};

it('shows the journal evidence and reconciled actual', () => {
  render(
    <MemoryRouter>
      <BudgetEvidenceDrawer year={2026} row={row} onClose={vi.fn()} />
    </MemoryRouter>
  );
  expect(screen.getByText(/2 baris jurnal dihitung/)).toBeInTheDocument();
  expect(screen.getByText(/total kredit − total debit/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '#467' })).toHaveAttribute(
    'href',
    '/general-journal/detail-transaction-journal/j1'
  );
  expect(screen.queryByText(/Realisasi terbaru berbeda/)).not.toBeInTheDocument();
});
