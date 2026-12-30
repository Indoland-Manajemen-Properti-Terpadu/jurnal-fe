import { fireEvent, render, screen, waitFor } from '@test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OpeningRow } from '../../domain/beginningBalance';
import { replaceOpeningRows } from '../../domain/openingBalanceImport';
import * as api from '../../infrastructure/openingBalanceImportApi';
import { OpeningBalanceImportModal } from './OpeningBalanceImportModal';

vi.mock('../../infrastructure/openingBalanceImportApi');

const rows: OpeningRow[] = [
  {
    id: 'kas',
    accountNumber: '1-10001',
    name: 'Kas',
    normalSide: 'debit',
    isContra: false,
    debit: 100,
    credit: 0,
  },
];

const chooseFile = (file: File) => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('opening balance import modal', () => {
  it('keeps the editor untouched when one row is invalid', async () => {
    vi.mocked(api.previewOpeningBalanceImport).mockResolvedValue({
      kind: 'OPENING_BALANCE',
      precision: 2,
      totalRows: 2,
      validRows: 1,
      invalidRows: 1,
      canApply: false,
      canImport: false,
      previewToken: null,
      summary: { totalDebit: 100, totalCredit: 0, difference: 100 },
      rows: [
        {
          rowNumber: 7,
          values: { accountNumber: '1-10001', debit: 100 },
          errors: [{ field: 'debit', message: 'Nominal tidak valid' }],
        },
      ],
    });
    const onApply = vi.fn();
    render(<OpeningBalanceImportModal opened rows={rows} onClose={vi.fn()} onApply={onApply} />);
    chooseFile(new File(['bad'], 'saldo.csv', { type: 'text/csv' }));

    expect(await screen.findByText('Nominal tidak valid')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masukkan 2 akun' })).toBeDisabled();
    expect(onApply).not.toHaveBeenCalled();
  });

  it('applies only after server revalidates the original file and token', async () => {
    vi.mocked(api.previewOpeningBalanceImport).mockResolvedValue({
      kind: 'OPENING_BALANCE',
      precision: 2,
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canApply: true,
      canImport: true,
      previewToken: 'token',
      summary: { totalDebit: 50, totalCredit: 0, difference: 50 },
      rows: [{ rowNumber: 6, values: { accountNumber: '1-10001', debit: 50 }, errors: [] }],
    });
    vi.mocked(api.applyOpeningBalanceImport).mockResolvedValue({
      replaceAll: true,
      applied: 1,
      balances: [{ account: 'kas', debit: 50, credit: 0 }],
    });
    const onApply = vi.fn();
    render(<OpeningBalanceImportModal opened rows={rows} onClose={vi.fn()} onApply={onApply} />);
    const file = new File(['ok'], 'saldo.csv', { type: 'text/csv' });
    chooseFile(file);
    fireEvent.click(await screen.findByRole('button', { name: 'Masukkan 1 akun' }));

    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
    expect(api.applyOpeningBalanceImport).toHaveBeenCalledWith(file, 'token');
  });

  it('shows an invalid amount as written in the file', async () => {
    vi.mocked(api.previewOpeningBalanceImport).mockResolvedValue({
      kind: 'OPENING_BALANCE',
      precision: 2,
      totalRows: 1,
      validRows: 0,
      invalidRows: 1,
      canApply: false,
      canImport: false,
      previewToken: null,
      summary: { totalDebit: 0, totalCredit: 0, difference: 0 },
      rows: [
        {
          rowNumber: 6,
          values: { accountNumber: '1-10001', debit: '1.000.000', credit: '1.500' },
          errors: [{ field: 'debit', message: 'Nominal tidak valid' }],
        },
      ],
    });
    render(<OpeningBalanceImportModal opened rows={rows} onClose={vi.fn()} onApply={vi.fn()} />);
    chooseFile(new File(['bad'], 'saldo.csv', { type: 'text/csv' }));

    expect(await screen.findByText('1.000.000')).toBeInTheDocument();
    expect(screen.getByText('1.500')).toBeInTheDocument();
  });

  it('says why nothing was applied when an account is missing from the page', async () => {
    vi.mocked(api.previewOpeningBalanceImport).mockResolvedValue({
      kind: 'OPENING_BALANCE',
      precision: 2,
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canApply: true,
      canImport: true,
      previewToken: 'token',
      summary: { totalDebit: 50, totalCredit: 0, difference: 50 },
      rows: [{ rowNumber: 6, values: { accountNumber: '1-10002', debit: 50 }, errors: [] }],
    });
    vi.mocked(api.applyOpeningBalanceImport).mockResolvedValue({
      replaceAll: true,
      applied: 1,
      balances: [{ account: 'lain', debit: 50, credit: 0 }],
    });
    const onClose = vi.fn();
    render(
      <OpeningBalanceImportModal
        opened
        rows={rows}
        onClose={onClose}
        onApply={(result) => replaceOpeningRows(rows, result)}
      />
    );
    chooseFile(new File(['ok'], 'saldo.csv', { type: 'text/csv' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Masukkan 1 akun' }));

    expect(await screen.findByText(/1 akun dari file tidak ada/)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('opens on the rows to fix and pages through all of them', async () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      rowNumber: index + 6,
      values: { accountNumber: `1-${20000 + index}`, debit: 1 },
      errors: index === 11 ? [{ field: 'debit', message: 'Nominal tidak valid' }] : [],
    }));
    vi.mocked(api.previewOpeningBalanceImport).mockResolvedValue({
      kind: 'OPENING_BALANCE',
      precision: 2,
      totalRows: 12,
      validRows: 11,
      invalidRows: 1,
      canApply: false,
      canImport: false,
      previewToken: null,
      summary: { totalDebit: 11, totalCredit: 0, difference: 11 },
      rows: many,
    });
    render(<OpeningBalanceImportModal opened rows={rows} onClose={vi.fn()} onApply={vi.fn()} />);
    chooseFile(new File(['bad'], 'saldo.csv', { type: 'text/csv' }));

    expect(await screen.findByText('1-20011')).toBeInTheDocument();
    expect(screen.queryByText('1-20000')).not.toBeInTheDocument();
    expect(screen.getByText(/1 dari 12 baris perlu diperbaiki/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Semua (12)' }));
    expect(screen.getByText('1-20000')).toBeInTheDocument();
    expect(screen.queryByText('1-20011')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByText('1-20011')).toBeInTheDocument();
  });

  it('keeps the file while its amounts are being applied', async () => {
    vi.mocked(api.previewOpeningBalanceImport).mockResolvedValue({
      kind: 'OPENING_BALANCE',
      precision: 2,
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canApply: true,
      canImport: true,
      previewToken: 'token',
      summary: { totalDebit: 50, totalCredit: 0, difference: 50 },
      rows: [{ rowNumber: 6, values: { accountNumber: '1-10001', debit: 50 }, errors: [] }],
    });
    vi.mocked(api.applyOpeningBalanceImport).mockReturnValue(new Promise(() => {}));
    render(<OpeningBalanceImportModal opened rows={rows} onClose={vi.fn()} onApply={vi.fn()} />);
    chooseFile(new File(['ok'], 'saldo.csv', { type: 'text/csv' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Masukkan 1 akun' }));

    expect(screen.getByRole('button', { name: 'Hapus saldo.csv' })).toBeDisabled();
  });
});
