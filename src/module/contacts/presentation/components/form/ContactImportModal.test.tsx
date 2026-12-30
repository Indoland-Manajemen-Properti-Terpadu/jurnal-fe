import { render, screen, userEvent } from '@test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContactImportModal } from './ContactImportModal';

const mocks = vi.hoisted(() => ({ preview: vi.fn(), commit: vi.fn(), download: vi.fn() }));

vi.mock('@/module/contacts/presentation/hooks/useContactQueries', () => ({
  useContactImport: () => ({
    preview: mocks.preview,
    commit: mocks.commit,
    downloadTemplate: mocks.download,
  }),
}));
vi.mock('@/module/profile', () => ({
  CONTACTS_MENU_ID: 'JP-CNTCT',
  useMenuRight: () => true,
}));

const pickFile = async () => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  await userEvent.upload(input, new File(['x'], 'kontak.xlsx'));
};

describe('ContactImportModal preview (PRO-186)', () => {
  beforeEach(() => {
    mocks.preview.mockReset();
    mocks.commit.mockReset();
    mocks.download.mockReset();
  });

  it('shows row-level errors and blocks commit until every row is valid', async () => {
    mocks.preview.mockResolvedValue({
      kind: 'contacts',
      precision: 'exact',
      totalRows: 1,
      validRows: 0,
      invalidRows: 1,
      canImport: false,
      columns: [{ key: 'identityNumber', title: 'Identity Number' }],
      rows: [
        {
          rowNumber: 6,
          values: { identityNumber: '123' },
          errors: [{ field: 'identityNumber', message: 'NIK KTP harus 16 digit angka' }],
        },
      ],
    });
    render(<ContactImportModal opened onClose={() => {}} />);
    // nothing to save until a file has been checked
    expect(screen.queryByRole('button', { name: /Simpan kontak/ })).toBeNull();
    await pickFile();

    expect(await screen.findByText('NIK KTP harus 16 digit angka')).toBeTruthy();
    expect(screen.getByText('Identity Number:')).toBeTruthy();
    expect(screen.getByText('6')).toBeTruthy();
    // The reason sits next to the row number, not after every data column.
    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers.at(-1)).toBe('Hasil periksa');
    expect(screen.getByRole('button', { name: /Simpan kontak/ })).toBeDisabled();
    expect(mocks.commit).not.toHaveBeenCalled();
  });

  it('clears row errors when another file is chosen', async () => {
    mocks.preview
      .mockResolvedValueOnce({
        kind: 'contacts',
        precision: 'exact',
        totalRows: 1,
        validRows: 0,
        invalidRows: 1,
        canImport: false,
        columns: [{ key: 'name', title: 'Nama' }],
        rows: [{ rowNumber: 6, values: { name: '' }, errors: [{ field: 'name', message: 'x' }] }],
      })
      .mockResolvedValueOnce({
        kind: 'contacts',
        precision: 'exact',
        totalRows: 1,
        validRows: 1,
        invalidRows: 0,
        canImport: true,
        previewToken: 'token',
        columns: [{ key: 'displayName', title: 'Nama Tampilan' }],
        rows: [
          {
            rowNumber: 6,
            values: { displayName: 'PT A', firstName: 'Aldi', termDays: 30, npwp: '123' },
            errors: [],
          },
        ],
      });
    render(<ContactImportModal opened onClose={() => {}} />);
    await pickFile();
    expect(await screen.findByText('x')).toBeTruthy();

    await pickFile();
    expect(await screen.findByText('PT A')).toBeTruthy();
    expect(screen.queryByText('Nama:')).toBeNull();
    expect(screen.getByText('Siap')).toBeTruthy();
    expect(screen.getByText('Semua 1 baris siap disimpan.')).toBeTruthy();
    expect(screen.getByText('30 hari')).toBeTruthy();
    expect(screen.getByText('Aldi')).toBeTruthy();
    // only the identifying fields are listed, not every column of the file
    expect(screen.queryByText('123')).toBeNull();
    expect(screen.getByRole('button', { name: 'Simpan 1 kontak' })).toBeEnabled();
  });
});
