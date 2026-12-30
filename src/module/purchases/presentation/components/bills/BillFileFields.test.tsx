import { render, screen } from '@test-utils';
import { describe, expect, it, vi } from 'vitest';
import type { Attachment } from '@/module/purchases/domain/purchaseCommon';
import { BillFileFields } from './BillFileFields';

const files = { invoice: [], tax: [] };

describe('BillFileFields', () => {
  it('explains the upload gate when advancing through a new bill', () => {
    render(<BillFileFields files={files} onChange={vi.fn()} taxRequired requiredForNext />);

    expect(screen.getByText('Wajib diunggah sebelum lanjut ke rincian item.')).toBeInTheDocument();
    expect(
      screen.getByText('Wajib diunggah sebelum lanjut jika tagihan memiliki PPN.')
    ).toBeInTheDocument();
  });

  it('marks the vendor invoice as required for verification and explains that drafts can omit it', () => {
    const { container } = render(<BillFileFields files={files} onChange={vi.fn()} />);

    expect(screen.getByText(/Invoice vendor/).closest('label')).toHaveAttribute('data-required');
    const invoiceRule = screen.getByText(
      /Boleh kosong saat simpan draf\. Wajib saat verifikasi\./i
    );
    expect(invoiceRule).toBeInTheDocument();
    expect(invoiceRule).toHaveAttribute('id');
    expect(
      Array.from(container.querySelectorAll('[aria-describedby]')).some((element) =>
        element.getAttribute('aria-describedby')?.split(/\s+/).includes(invoiceRule.id)
      )
    ).toBe(true);
  });

  it('marks the tax invoice only when the bill has VAT and explains the condition', () => {
    const { rerender } = render(
      <BillFileFields files={files} onChange={vi.fn()} taxRequired={false} />
    );

    expect(screen.getByText(/^Faktur pajak/).closest('label')).not.toHaveAttribute('data-required');
    expect(
      screen.getByText(/wajib saat verifikasi jika tagihan memiliki PPN/i)
    ).toBeInTheDocument();

    rerender(<BillFileFields files={files} onChange={vi.fn()} taxRequired />);
    expect(screen.getByText(/^Faktur pajak/).closest('label')).toHaveAttribute('data-required');
  });

  it('uses a compact replacement control after an invoice file is selected', () => {
    render(
      <BillFileFields
        files={{
          invoice: [new File(['invoice'], 'invoice.pdf', { type: 'application/pdf' })],
          tax: [],
        }}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText('invoice.pdf')).toBeInTheDocument();
    expect(screen.getByText('Ganti berkas: pilih berkas')).toBeInTheDocument();
    expect(screen.queryByText('Berkas yang akan dikirim saat disimpan')).not.toBeInTheDocument();
  });

  it('shows the stored invoice file in the matching field while keeping replacement upload available', () => {
    const attachment: Attachment = {
      id: 'attachment-1',
      name: 'invoice-vendor.pdf',
      url: 'https://api.example.test/uploads/invoice-vendor.pdf',
      mimeType: 'application/pdf',
      kind: 'VENDOR_INVOICE',
      kindLabel: 'Invoice vendor',
    };

    render(
      <BillFileFields
        files={files}
        onChange={vi.fn()}
        existingAttachments={{ invoice: attachment }}
      />
    );

    expect(screen.getByRole('link', { name: 'invoice-vendor.pdf' })).toHaveAttribute(
      'href',
      attachment.url
    );
    expect(screen.getAllByText('Tarik berkas ke sini, atau pilih berkas')).toHaveLength(2);
    expect(screen.getByText(/^Faktur pajak/).closest('label')).not.toHaveAttribute('data-required');
  });
});
