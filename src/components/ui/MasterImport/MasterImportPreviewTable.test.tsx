import { render, screen } from '@test-utils';
import { describe, expect, it } from 'vitest';
import { MasterImportPreviewTable } from './MasterImportPreviewTable';

const show = (field: string) =>
  render(
    <MasterImportPreviewTable
      columns={[{ key: 'name', title: 'Nama' }]}
      rows={[{ rowNumber: 6, values: {}, errors: [{ field, message: 'Wajib diisi.' }] }]}
      rowLabel="Baris"
      errorTitle="Hasil periksa"
      readyLabel="Siap"
      noRowsLabel="Kosong"
    />
  );

describe('master import preview table', () => {
  it('names the column an error belongs to', () => {
    show('name');

    expect(screen.getByText('Nama:')).toBeInTheDocument();
  });

  it('shows only the message when no column matches the field', () => {
    show('mappingAccount.defaultPaymentTerm');

    expect(screen.getByText('Wajib diisi.')).toBeInTheDocument();
    expect(screen.queryByText(/mappingAccount/)).not.toBeInTheDocument();
  });

  it('puts the check result after the data columns', () => {
    show('name');

    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toEqual(['Baris', 'Nama', 'Hasil periksa']);
  });

  it('keeps the row number and the result in view while scrolling sideways', () => {
    show('name');

    // a clipping table would swallow the sticky cells
    expect(screen.getByRole('table')).toHaveStyle({ overflow: 'visible' });
    for (const cell of [
      screen.getByRole('columnheader', { name: 'Baris' }),
      screen.getByRole('columnheader', { name: 'Hasil periksa' }),
      screen.getByRole('cell', { name: '6' }),
      screen.getByRole('cell', { name: /Wajib diisi/ }),
    ]) {
      expect(cell).toHaveStyle({ position: 'sticky' });
    }
  });

  it('paints the header above the pinned cells that scroll under it', () => {
    show('name');

    const layer = (cell: HTMLElement) => Number(cell.style.zIndex);
    const corner = screen.getByRole('columnheader', { name: 'Baris' });
    const result = screen.getByRole('columnheader', { name: 'Hasil periksa' });
    const data = screen.getByRole('columnheader', { name: 'Nama' });
    const body = layer(screen.getByRole('cell', { name: '6' }));
    for (const header of [corner, result, data]) {
      expect(layer(header)).toBeGreaterThan(body);
    }
    expect(layer(corner)).toBeGreaterThan(layer(data));
  });
});
