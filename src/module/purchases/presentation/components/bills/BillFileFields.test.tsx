import { render, screen } from '@test-utils';
import { describe, expect, it, vi } from 'vitest';
import { BillFileFields } from './BillFileFields';

const files = { invoice: [], tax: [] };

describe('BillFileFields', () => {
  it('marks the vendor invoice as required for verification and explains that drafts can omit it', () => {
    render(<BillFileFields files={files} onChange={vi.fn()} />);

    expect(screen.getByText(/Invoice vendor/).closest('p')).toHaveTextContent('Invoice vendor *');
    expect(
      screen.getByText(/Boleh kosong saat simpan draf\. Wajib saat verifikasi\./i)
    ).toBeInTheDocument();
  });

  it('marks the tax invoice only when the bill has VAT and explains the condition', () => {
    const { rerender } = render(
      <BillFileFields files={files} onChange={vi.fn()} taxRequired={false} />
    );

    expect(screen.getByText(/^Faktur pajak/).closest('p')).not.toHaveTextContent('*');
    expect(
      screen.getByText(/wajib saat verifikasi jika tagihan memiliki PPN/i)
    ).toBeInTheDocument();

    rerender(<BillFileFields files={files} onChange={vi.fn()} taxRequired />);
    expect(screen.getByText(/^Faktur pajak/).closest('p')).toHaveTextContent('Faktur pajak *');
  });
});
