import { fireEvent, render, screen } from '@test-utils';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { BudgetImportModal } from './BudgetImportModal';

const api = vi.hoisted(() => ({ preview: vi.fn(), apply: vi.fn(), template: vi.fn() }));

vi.mock('@mantine/dropzone', async (importOriginal) => {
  const original = await importOriginal<typeof import('@mantine/dropzone')>();
  const MockDropzone = Object.assign(
    ({ onDrop, children }: { onDrop: (files: File[]) => void; children: React.ReactNode }) => (
      <div>
        <input
          type="file"
          onChange={(event) => onDrop(Array.from(event.currentTarget.files ?? []))}
        />
        {children}
      </div>
    ),
    {
      Accept: () => null,
      Reject: () => null,
      Idle: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    }
  );
  return {
    ...original,
    Dropzone: MockDropzone,
  };
});
vi.mock('../../infrastructure/budgetImportApi', () => ({
  previewBudgetImport: api.preview,
  applyBudgetImport: api.apply,
  downloadBudgetImportTemplate: api.template,
  budgetImportError: (_error: unknown, fallback: string) => fallback,
}));

const lines = [{ account: 'a1', month: 1, amount: 42 }];
const renderModal = (onApply = vi.fn()) => {
  render(
    <BudgetImportModal
      opened
      onClose={vi.fn()}
      onApply={onApply}
      year={2026}
      revision={3}
      lines={lines}
      accounts={[{ id: 'a1', name: 'Iklan', accountNumber: '6-1', categoryID: 'BOP' }]}
    />
  );
  return onApply;
};
const upload = async (file: File) => {
  expect(await screen.findByText('File isian')).toBeInTheDocument();
  fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
    target: { files: [file] },
  });
};

describe('budget import modal', () => {
  afterEach(() => {
    api.preview.mockReset();
    api.apply.mockReset();
    api.template.mockReset();
    vi.restoreAllMocks();
  });

  it('shows row errors and keeps apply disabled for an invalid preview', async () => {
    api.preview.mockResolvedValue({
      totalRows: 1,
      validRows: 0,
      invalidRows: 1,
      canApply: false,
      canImport: false,
      previewToken: null,
      precision: 2,
      columns: [{ key: 'account', title: 'Akun', type: 'string' }],
      rows: [
        {
          rowNumber: 6,
          values: { account: 'unknown' },
          errors: [{ field: 'account', message: 'Akun tidak ditemukan' }],
        },
      ],
    });
    renderModal();
    const file = new File(['x'], 'invalid.csv', { type: 'text/csv' });
    await upload(file);
    expect(await screen.findByText('Akun tidak ditemukan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masukkan akun' })).toBeDisabled();
    expect(api.preview).toHaveBeenCalledWith(2026, 3, file);
    expect(api.apply).not.toHaveBeenCalled();
  });

  it('passes the same file and token to apply, then returns only its lines', async () => {
    api.preview.mockResolvedValue({
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canApply: true,
      canImport: true,
      previewToken: 'token',
      precision: 2,
      columns: [{ key: 'account', title: 'Akun', type: 'string' }],
      rows: [{ rowNumber: 6, values: { account: '6-1 · Iklan' }, errors: [] }],
    });
    const imported = Array.from({ length: 12 }, (_, index) => ({
      account: 'a1',
      month: index + 1,
      amount: index === 11 ? 10000001 : 10000000,
    }));
    api.apply.mockResolvedValue({ replaceAll: false, applied: 1, lines: imported, precision: 2 });
    const onApply = renderModal();
    const file = new File(['x'], 'budget.csv', { type: 'text/csv' });
    await upload(file);
    expect(await screen.findByText(/Semua 1 baris siap/)).toBeInTheDocument();
    expect(screen.getByText('CSV · 1 baris terbaca')).toBeInTheDocument();
    expect(screen.getByText(/Ganti berkas:/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Masukkan 1 akun' }));
    expect(api.apply).toHaveBeenCalledWith(2026, 3, file, 'token');
    expect(onApply).toHaveBeenCalledWith(imported);
  });

  it('rejects unsupported files before sending preview', async () => {
    renderModal();
    await upload(new File(['x'], 'budget.xls'));
    expect(await screen.findByText('Pilih file .xlsx atau .csv.')).toBeInTheDocument();
    expect(api.preview).not.toHaveBeenCalled();
  });

  it('clears the selected file and preview when the file is removed', async () => {
    api.preview.mockResolvedValue({
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canApply: true,
      canImport: true,
      previewToken: 'token',
      precision: 2,
      columns: [{ key: 'account', title: 'Akun', type: 'string' }],
      rows: [{ rowNumber: 6, values: { account: '6-1 · Iklan' }, errors: [] }],
    });
    renderModal();
    await upload(new File(['x'], 'budget.csv', { type: 'text/csv' }));
    expect(await screen.findByText(/Semua 1 baris siap/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masukkan 1 akun' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Hapus budget.csv' }));

    expect(screen.getByRole('button', { name: 'Masukkan akun' })).toBeDisabled();
    expect(screen.queryByText(/Semua 1 baris siap/)).not.toBeInTheDocument();
  });

  it('requests a template with the current editor snapshot', async () => {
    api.template.mockRejectedValue(new Error('network'));
    renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Unduh template' }));
    expect(api.template).toHaveBeenCalledWith(2026, 3, lines);
  });

  it('clears a preview after apply fails so the file must be checked again', async () => {
    api.preview.mockResolvedValue({
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canApply: true,
      canImport: true,
      previewToken: 'token',
      precision: 2,
      columns: [{ key: 'account', title: 'Akun', type: 'string' }],
      rows: [{ rowNumber: 6, values: { account: '6-1 · Iklan' }, errors: [] }],
    });
    api.apply.mockRejectedValue(new Error('stale'));
    const onApply = renderModal();
    await upload(new File(['x'], 'budget.csv', { type: 'text/csv' }));
    expect(await screen.findByText(/Semua 1 baris siap/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Masukkan 1 akun' }));
    expect(await screen.findByText(/Angka gagal dimasukkan/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masukkan akun' })).toBeDisabled();
    expect(onApply).not.toHaveBeenCalled();
  });
});
