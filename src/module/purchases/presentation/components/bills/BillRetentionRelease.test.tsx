import { render, screen } from '@test-utils';
import { MemoryRouter } from 'react-router-dom';
import type { PurchaseBill } from '@/module/purchases/domain/purchaseDocuments';
import { BillInfoCard } from '@/module/purchases/presentation/components/bills/BillInfoCard';
import { BillRetentionReleaseAmountsCard } from '@/module/purchases/presentation/components/bills/BillRetentionReleaseAmountsCard';

const retentionBill = (overrides: Partial<PurchaseBill> = {}): PurchaseBill =>
  ({
    id: 'bill-1',
    number: 'INV-RET-1',
    date: '2026-12-02',
    memo: '',
    createdById: 'user-1',
    createdAt: '2026-12-02T00:00:00.000Z',
    attachments: [],
    subtotal: 1_000_000,
    discountType: null,
    discountValue: 0,
    discountAmount: 0,
    taxAmount: 0,
    total: 1_000_000,
    withholdingType: null,
    withholdingValue: 0,
    withholdingAmount: 50_000,
    withholdingTaxCode: null,
    finalAmount: 950_000,
    isPriceIncludeTax: false,
    journals: [],
    source: 'ORDER',
    noMatch: false,
    kind: 'RETENTION_RELEASE',
    bastNumber: 'BAST-001',
    bastDate: '2026-12-02',
    statusLabel: 'Dibayar',
    displayStatus: 'PAID',
    displayStatusLabel: 'Dibayar',
    vendor: { id: 'vendor-1', name: 'Vendor Uji' },
    purchaseOrderId: 'order-1',
    vendorInvoiceNumber: '',
    taxInvoiceNumber: '',
    vendorInvoiceTotal: null,
    dueDate: null,
    paymentTermName: null,
    status: 'PAID',
    items: [],
    tags: [],
    paidAmount: 950_000,
    returnedAmount: 0,
    creditAppliedAmount: 0,
    remainingAmount: 0,
    heldAmount: 0,
    requestableAmount: 0,
    goodsReceiptRefs: [],
    purchaseOrderRefs: [{ id: 'order-1', number: 'SPK-001', status: 'COMPLETED' }],
    paymentRequestRefs: [],
    returnRefs: [],
    variances: [],
    creditApplications: [],
    journalId: null,
    verifiedAt: null,
    ...overrides,
  }) as PurchaseBill;

describe('retention release bill details', () => {
  it('shows the BAST number and linked PO/SPK without ordinary invoice fields', () => {
    render(
      <MemoryRouter>
        <BillInfoCard bill={retentionBill()} />
      </MemoryRouter>
    );

    expect(screen.getByText('Pelepasan retensi')).toBeInTheDocument();
    expect(screen.getByText('BAST-001')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'SPK-001' })).toBeInTheDocument();
    expect(screen.queryByText('Nomor faktur pajak')).not.toBeInTheDocument();
    expect(screen.queryByText('Jatuh tempo')).not.toBeInTheDocument();
    expect(screen.getByText('Tanggal BAST').parentElement).toHaveTextContent(/2 Des 2026/);
  });

  it('shows total, withholding and the server final amount without a tax or balance row', () => {
    render(<BillRetentionReleaseAmountsCard bill={retentionBill()} />);

    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getByText('Potongan PPh')).toBeInTheDocument();
    expect(screen.getByText('Dibayar')).toBeInTheDocument();
    expect(screen.getByText(/1\.000\.000/)).toBeInTheDocument();
    expect(screen.getByText('Potongan PPh').parentElement).toHaveTextContent(/50\.000/);
    expect(screen.getByText('Dibayar').parentElement).toHaveTextContent(/950\.000/);
    expect(screen.queryByText('PPN')).not.toBeInTheDocument();
    expect(screen.queryByText('Sisa hutang')).not.toBeInTheDocument();
  });
});
