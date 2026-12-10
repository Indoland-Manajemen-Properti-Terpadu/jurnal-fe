import { render, screen } from '@test-utils';
import type { Attachment } from '@/module/purchases/domain/purchaseCommon';
import { AttachmentsCard } from './AttachmentsCard';

vi.mock('@/module/purchases/presentation/hooks/usePurchaseMutations', () => ({
  useUploadAttachments: () => ({ isPending: false, mutate: vi.fn() }),
}));

const file: Attachment = {
  id: 'attachment-1',
  name: 'bukti-transfer-0014.pdf',
  url: 'https://api.example.test/uploads/bukti-transfer-0014.pdf',
  mimeType: 'application/pdf',
  kind: 'OTHER',
  kindLabel: '',
};

const invoiceFile: Attachment = {
  ...file,
  id: 'attachment-invoice',
  name: 'invoice-vendor-001.pdf',
  kind: 'VENDOR_INVOICE',
  kindLabel: 'Invoice vendor',
};

describe('AttachmentsCard reference file actions', () => {
  it('shows the file count and accessible preview, download, and share actions', () => {
    render(
      <AttachmentsCard
        target="payment"
        documentId="payment-1"
        attachments={[file]}
        canUpload={false}
        titleKey="paymentRequests.detail.transferProofTitle"
        subtitleKey="paymentRequests.detail.transferProofSubtitle"
        showCount
        showFileActions
      />
    );

    expect(screen.getByText('1 berkas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lihat berkas' })).toHaveAttribute('href', file.url);
    expect(screen.getByRole('link', { name: 'Unduh berkas' })).toHaveAttribute(
      'download',
      file.name
    );
    expect(screen.getByRole('button', { name: 'Bagikan berkas' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tambah Lampiran' })).not.toBeInTheDocument();
  });

  it('shows only the empty attachment message in a read-only inline section', () => {
    render(
      <AttachmentsCard
        bare
        target="request"
        documentId="request-1"
        attachments={[]}
        canUpload={false}
        titleKey="procurement.notes.evidenceTitle"
      />
    );

    expect(screen.getByText('Bukti negosiasi')).toBeInTheDocument();
    expect(screen.getByText('Belum ada lampiran.')).toBeInTheDocument();
    expect(screen.queryByText(/Maksimal 5 berkas/)).not.toBeInTheDocument();
  });

  it('shows the bill file kind inline after the filename without a badge', () => {
    render(
      <AttachmentsCard
        target="bill"
        documentId="bill-1"
        attachments={[invoiceFile]}
        canUpload={false}
        showFileActions
      />
    );

    expect(screen.getByText('invoice-vendor-001.pdf — Invoice vendor')).toBeInTheDocument();
    expect(screen.queryByText('Invoice vendor')).not.toBeInTheDocument();
  });
});
