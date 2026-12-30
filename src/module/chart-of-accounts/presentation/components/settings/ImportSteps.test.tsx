import { render, screen } from '@test-utils';
import { setLanguage } from '@/i18n';
import { ImportDoneStep } from './ImportDoneStep';
import { ImportPreviewActions, ImportPreviewStep } from './ImportPreviewStep';

const previewProps = {
  totalRows: 3,
  validCount: 2,
  invalidCount: 1,
  rows: [
    { item: { accountNumber: '1-10001', name: 'Kas', amount: 1500000 }, isValid: true },
    {
      item: { accountNumber: '1-10001', name: 'Dobel' },
      isValid: false,
      errors: ['Nomor akun duplikat'],
    },
  ],
  filter: 'all' as const,
  onFilterChange: vi.fn(),
  searchQuery: '',
  onSearchChange: vi.fn(),
};

const actionProps = {
  validCount: 2,
  invalidCount: 1,
  isCommitting: false,
  onBack: vi.fn(),
  onCommit: vi.fn(),
};

describe('import wizard steps (i18n)', () => {
  afterEach(() => setLanguage('id'));

  it('renders the preview summary in Indonesian with the counts filled in', () => {
    render(<ImportPreviewStep {...previewProps} />);
    expect(screen.getByText('Nomor akun duplikat')).toBeInTheDocument();
    expect(screen.getByText(/Ada 1 baris yang perlu diperbaiki/)).toBeInTheDocument();
  });

  it('blocks the commit while a row is wrong', () => {
    render(<ImportPreviewActions {...actionProps} canImport />);
    expect(screen.getByRole('button', { name: /Simpan & Impor \(2 Akun\)/ })).toBeDisabled();
  });

  it('keeps the check result in the last column, without summary tiles above the table', () => {
    render(<ImportPreviewStep {...previewProps} />);
    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers[headers.length - 1]).toBe('Hasil periksa');
    expect(screen.queryByText('Total Baris')).not.toBeInTheDocument();
  });

  it('shows a dash for a name the server could not read from a formula', () => {
    render(
      <ImportPreviewStep
        {...previewProps}
        rows={[{ item: { accountNumber: '1-10009', name: 'NaN' }, isValid: false }]}
      />
    );
    expect(screen.queryByText('NaN')).not.toBeInTheDocument();
  });

  it('renders the same screen in English', () => {
    setLanguage('en');
    render(<ImportPreviewStep {...previewProps} />);
    expect(screen.getByText('Account Name')).toBeInTheDocument();
    render(<ImportPreviewActions {...actionProps} />);
    expect(screen.getByRole('button', { name: /Save & Import \(2 Accounts\)/ })).toBeDisabled();
  });

  it('disables the commit button when no row is valid', () => {
    render(<ImportPreviewStep {...previewProps} validCount={0} rows={[]} />);
    render(<ImportPreviewActions {...actionProps} validCount={0} invalidCount={0} canImport />);
    expect(screen.getByRole('button', { name: /Simpan & Impor \(0 Akun\)/ })).toBeDisabled();
    expect(screen.getByText('Tidak ada data akun yang cocok dengan filter.')).toBeInTheDocument();
  });

  it('shows the imported count on the done step', () => {
    render(<ImportDoneStep importedCount={7} onClose={vi.fn()} />);
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('Impor Bagan Akun Berhasil!')).toBeInTheDocument();
  });
});
