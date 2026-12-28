import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@test-utils';
import { SettingsImportModal } from './SettingsImportModal';

const state = vi.hoisted(() => ({
  canCreate: true,
  preview: vi.fn(),
  commit: vi.fn(),
  reset: vi.fn(),
}));

vi.mock('../hooks/useSettingsImport', () => ({
  settingsImportError: () => 'Gagal',
  useSettingsImport: () => ({
    canCreate: state.canCreate,
    download: { isPending: false, mutateAsync: vi.fn() },
    preview: { isPending: false, mutateAsync: state.preview, reset: state.reset },
    commit: { isPending: false, mutateAsync: state.commit, reset: state.reset },
  }),
}));

const invalidPreview = {
  kind: 'paymentMethods',
  precision: 2,
  totalRows: 2,
  validRows: 1,
  invalidRows: 1,
  canImport: false,
  columns: [{ key: 'name', title: 'Nama Metode', type: 'string' }],
  rows: [
    { rowNumber: 6, values: { name: 'Tunai' }, errors: [] },
    { rowNumber: 7, values: { name: '' }, errors: [{ field: 'name', message: 'Nama wajib' }] },
  ],
  previewToken: null,
};

describe('SettingsImportModal', () => {
  it('shows the bad row and prevents committing a partly invalid file', async () => {
    state.canCreate = true;
    state.preview.mockResolvedValueOnce(invalidPreview);
    state.preview.mockImplementationOnce(() => new Promise(() => {}));
    const user = userEvent.setup();
    render(<SettingsImportModal kind="paymentMethods" opened onClose={vi.fn()} />);
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('File input missing');

    await user.upload(input, new File(['data'], 'methods.csv', { type: 'text/csv' }));
    expect(await screen.findByText('Nama wajib')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simpan 2 metode pembayaran' })).toBeDisabled();
    expect(state.commit).not.toHaveBeenCalled();

    await user.upload(input, new File(['new'], 'new.csv', { type: 'text/csv' }));
    await waitFor(() => expect(screen.queryByText('Nama wajib')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Simpan metode pembayaran' })).toBeDisabled();
  });

  it('only offers template download to a read-only user', () => {
    state.canCreate = false;
    render(<SettingsImportModal kind="taxes" opened onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Unduh template' })).toBeInTheDocument();
    expect(document.querySelector('input[type="file"]')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Simpan parameter pajak' })
    ).not.toBeInTheDocument();
  });

  it('commits a fully valid file with its preview token and closes', async () => {
    state.canCreate = true;
    state.preview.mockResolvedValue({
      ...invalidPreview,
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canImport: true,
      rows: [invalidPreview.rows[0]],
      previewToken: 'preview-123',
    });
    state.commit.mockResolvedValue({ imported: 1, importedLines: 1, failed: 0 });
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SettingsImportModal kind="paymentMethods" opened onClose={onClose} />);
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('File input missing');
    const file = new File(['data'], 'methods.csv', { type: 'text/csv' });
    await user.upload(input, file);
    await user.click(await screen.findByRole('button', { name: 'Simpan 1 metode pembayaran' }));
    expect(state.commit).toHaveBeenCalledWith({ file, token: 'preview-123' });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
