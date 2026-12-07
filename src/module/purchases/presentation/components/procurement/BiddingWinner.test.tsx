import { render, screen } from '@test-utils';
import { describe, expect, it } from 'vitest';
import type { Procurement, Quote, TermSchedule } from '@/module/purchases/domain/procurement';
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
    maintenanceDuration: 0,
    maintenanceUnit: 'month',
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
  rejectKind: null,
  revisionNote: '',
  rejections: [],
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

const advanceSchedule: TermSchedule = {
  rows: [
    {
      kind: 'ADVANCE',
      seq: 0,
      of: 2,
      label: 'Uang muka 20%',
      percent: 20,
      amount: 200,
      retentionAmount: 0,
      withheld: false,
    },
    {
      kind: 'TERM',
      seq: 1,
      of: 2,
      label: 'Pelunasan',
      percent: 80,
      amount: 800,
      retentionAmount: 0,
      withheld: false,
    },
  ],
  percent: 100,
  amount: 1000,
  retentionAmount: 0,
  advanceAmount: 200,
  advancePercent: 20,
  afterAdvanceAmount: 800,
  afterAdvancePercent: 80,
};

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

  it('shows the other vendor term while showing the chosen DP once in its schedule', () => {
    const otherQuote: Quote = {
      ...quote,
      id: 'quote-2',
      vendor: { ...quote.vendor, id: 'vendor-2', name: 'Vendor B' },
      number: 'QT-002',
      term: { ...quote.term!, name: 'DP + Retensi + Pelunasan' },
    };
    const withOtherQuote: Procurement = {
      ...procurement,
      quotes: [quote, otherQuote],
      totals: {
        ...procurement.totals,
        [quote.id]: { ...procurement.totals[quote.id], schedule: advanceSchedule },
        [otherQuote.id]: {
          ...procurement.totals[quote.id],
          schedule: null,
          total: 1100,
        },
      },
    };

    render(
      <BiddingWinner
        procurement={withOtherQuote}
        items={items}
        editable
        busy={false}
        onChoose={() => undefined}
      />
    );

    expect(screen.getByText(/QT-002/).parentElement).toHaveTextContent('DP + Retensi + Pelunasan');
    expect(screen.queryByText('DP + Pelunasan')).not.toBeInTheDocument();
    expect(screen.getAllByText('Uang muka 20%')).toHaveLength(1);
  });

  it('holds winner selection until every active vendor has four scores', () => {
    const first = { ...quote, scores: { price: 5, spec: 4, delivery: 3, term: 2 } };
    const second = {
      ...quote,
      id: 'quote-2',
      vendor: { ...quote.vendor, id: 'vendor-2', name: 'Vendor B' },
      scores: { price: 5, spec: 4, delivery: 3, term: null },
    };
    const draft = {
      ...procurement,
      status: 'DRAFT',
      winnerId: null,
      quotes: [first, second],
      totals: {
        [first.id]: { ...procurement.totals[quote.id], score: 4 },
        [second.id]: { ...procurement.totals[quote.id], score: null },
      },
    } as Procurement;

    const { rerender } = render(
      <BiddingWinner
        procurement={draft}
        items={items}
        editable
        busy={false}
        onChoose={() => undefined}
      />
    );
    expect(screen.getAllByRole('button', { name: 'Pilih vendor ini' })).toHaveLength(2);
    screen.getAllByRole('button', { name: 'Pilih vendor ini' }).forEach((button) => {
      expect(button).toBeDisabled();
    });

    rerender(
      <BiddingWinner
        procurement={{
          ...draft,
          quotes: [first, { ...second, scores: { ...second.scores, term: 2 } }],
        }}
        items={items}
        editable
        busy={false}
        onChoose={() => undefined}
      />
    );
    screen.getAllByRole('button', { name: 'Pilih vendor ini' }).forEach((button) => {
      expect(button).toBeEnabled();
    });
  });
});
