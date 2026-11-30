import { render, screen } from '@test-utils';
import { describe, expect, it } from 'vitest';
import type { Procurement, Quote } from '@/module/purchases/domain/procurement';
import type { RequestItem } from '@/module/purchases/domain/purchaseRequest';
import { BiddingWinner } from './BiddingWinner';

const quote: Quote = {
  id: 'quote-1',
  vendor: { id: 'vendor-1', name: 'Vendor A', paymentTermDays: null, npwp: null },
  number: 'QT-001',
  validUntil: null,
  description: '',
  attachments: [],
  paymentTermId: 'term-1',
  term: {
    paymentTermId: 'term-1',
    name: 'DP + Pelunasan',
    advanceType: 'partial',
    billingSplit: 'single',
    hasDueTerm: false,
    hasRetention: false,
    advancePercent: 20,
    installments: null,
    installmentPercents: [],
    dueDays: null,
    periods: null,
    periodUnit: null,
    retentionPercent: 0,
    maintenanceMonths: 0,
  },
  leadDays: 3,
  warranty: '',
  withReceipt: false,
  isPriceIncludeTax: false,
  discountType: 'nominal',
  discountValue: 0,
  discountAmount: 0,
  shippingAmount: 0,
  lines: [
    {
      requestItemId: 'item-1',
      unitPrice: 1000,
      finalPrice: null,
      specification: '',
      taxId: '',
      taxName: '',
    },
  ],
  scores: { price: null, spec: null, delivery: null, term: null },
};

const procurement: Procurement = {
  route: 'BIDDING',
  rejectedWinners: [],
  status: 'APPROVED',
  singleReason: '',
  belowMinQuotesReason: '',
  winnerId: 'vendor-1',
  reason: '',
  negotiationNote: '',
  negotiationAttachments: [],
  quotes: [quote],
  totals: {
    [quote.id]: {
      complete: true,
      rejected: false,
      schedule: null,
      subtotal: 1000,
      discountAmount: 0,
      taxAmount: 0,
      shippingAmount: 0,
      total: 1000,
      score: null,
      vendorOrders: 0,
      vendorLastOrderDate: null,
    },
  },
  cheapestVendorId: 'vendor-1',
  estimatedValue: 1000,
  minQuotes: 1,
  biddingNumber: 'BID-001',
  submitErrors: [],
  scoreCriteria: [],
  approvalPreview: [],
  approval: {
    plan: [],
    entries: [],
    pending: [],
    canDecide: false,
    rejectionReason: null,
    rejectedAt: null,
  },
};

const items: RequestItem[] = [
  {
    id: 'item-1',
    kind: 'GOODS',
    product: null,
    description: 'Kertas',
    specification: '',
    quantity: 1,
    unit: null,
  },
];

describe('BiddingWinner', () => {
  it('keeps the chosen quote identity without repeating the term shown in the quote table', () => {
    render(
      <BiddingWinner
        procurement={procurement}
        items={items}
        editable={false}
        busy={false}
        onChoose={() => undefined}
      />
    );

    expect(screen.getByText(/QT-001/)).toHaveTextContent('QT-001 · 3 hari');
    expect(screen.queryByText(/DP \+ Pelunasan/)).not.toBeInTheDocument();
  });
});
