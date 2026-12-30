import { render, screen } from '@test-utils';
import { describe, expect, it } from 'vitest';
import type { MasterImportPreview } from '@/lib/http/masterImport';
import { ProductImportPreview } from './ProductImportPreview';

const preview = (count: number): MasterImportPreview => ({
  kind: 'PRODUCT',
  totalRows: count,
  validRows: 0,
  invalidRows: count,
  canImport: false,
  precision: 2,
  columns: [{ key: 'salesUnit', title: 'Satuan Jual' }],
  rows: Array.from({ length: count }, (_, index) => ({
    rowNumber: index + 6,
    values: { name: `Produk ${index + 1}` },
    errors: [{ field: 'salesUnit', message: 'Wajib diisi bila Dijual = Ya.' }],
  })),
});

describe('product import preview', () => {
  it('names the column an error belongs to', () => {
    render(<ProductImportPreview preview={preview(1)} />);

    expect(screen.getByText('Satuan Jual:')).toBeInTheDocument();
  });

  it('keeps the other file columns reachable beside the leading ones', () => {
    render(<ProductImportPreview preview={preview(1)} />);

    expect(screen.getByRole('columnheader', { name: 'Satuan Jual' })).toBeInTheDocument();
  });

  it('writes accepted prices as rupiah and leaves refused ones as in the file', () => {
    const data = preview(1);
    data.rows = [
      {
        rowNumber: 6,
        values: { salesPrice: '10.000', purchasePrice: 8000 },
        errors: [{ field: 'salesPrice', message: 'Harga teks ambigu.' }],
      },
    ];
    render(<ProductImportPreview preview={data} />);

    expect(screen.getByText('10.000')).toBeInTheDocument();
    expect(screen.getByText(/^Rp\s8\.000,00$/)).toBeInTheDocument();
  });

  it('shows ten rows per page', () => {
    render(<ProductImportPreview preview={preview(20)} />);

    expect(screen.getByText('Menampilkan 1–10 dari 20 baris')).toBeInTheDocument();
    expect(screen.queryByText('Produk 11')).not.toBeInTheDocument();
  });
});
