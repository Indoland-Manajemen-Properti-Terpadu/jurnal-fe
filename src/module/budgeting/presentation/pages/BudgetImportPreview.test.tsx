import { render, screen } from '@test-utils';
import type { BudgetImportPreview as Preview } from '../../domain/budgetImport';
import { BudgetImportPreview } from './BudgetImportPreview';

const columns = [
  { key: 'account', title: 'Akun', type: 'string' },
  ...Array.from({ length: 12 }, (_, index) => ({
    key: `month${index + 1}`,
    title: new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date(2026, index, 1)),
    type: 'number',
  })),
];
const values = Object.fromEntries([
  ['account', '6-1 · Iklan'],
  ...Array.from({ length: 12 }, (_, index) => [`month${index + 1}`, '1.000.000,00']),
]);
const basePreview: Preview = {
  totalRows: 1,
  validRows: 1,
  invalidRows: 0,
  canApply: true,
  canImport: true,
  previewToken: 'token',
  precision: 2,
  columns,
  rows: [{ rowNumber: 6, values, errors: [] }],
};
const accounts = [{ id: 'a1', name: 'Iklan', accountNumber: '6-1', categoryID: 'BOP' }];

describe('<BudgetImportPreview />', () => {
  it('summarizes all months in the compact preview', () => {
    render(<BudgetImportPreview preview={basePreview} accounts={accounts} />);

    expect(screen.getByText('12 bulan diisi')).toBeInTheDocument();
    expect(screen.getByText(/12\.000\.000,00/)).toBeInTheDocument();
    expect(screen.getByText('Beban operasional')).toBeInTheDocument();
    expect(screen.getByText('Siap')).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Januari' })).not.toBeInTheDocument();
  });

  it('shows monthly validation errors in the compact result column', () => {
    const preview: Preview = {
      ...basePreview,
      validRows: 0,
      invalidRows: 1,
      canApply: false,
      previewToken: null,
      rows: [{ ...basePreview.rows[0], errors: [{ field: 'month1', message: 'Januari salah' }] }],
    };
    render(<BudgetImportPreview preview={preview} accounts={accounts} />);

    expect(screen.getByText('Januari salah')).toBeInTheDocument();
    expect(screen.getByText('Perlu perbaikan')).toBeInTheDocument();
  });
});
