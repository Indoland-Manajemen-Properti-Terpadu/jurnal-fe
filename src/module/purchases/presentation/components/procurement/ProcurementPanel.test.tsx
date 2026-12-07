import type { ReactNode } from 'react';
import { render, screen } from '@test-utils';
import type { Procurement, Quote } from '@/module/purchases/domain/procurement';
import type { PurchaseRequest } from '@/module/purchases/domain/purchaseRequest';
import { ProcurementPanel } from './ProcurementPanel';

vi.mock('@/i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseMutations', () => ({
  useSaveProcurement: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useSubmitProcurement: () => ({ isPending: false, mutate: vi.fn() }),
  useApproveProcurement: () => ({ isPending: false, mutate: vi.fn() }),
  useRejectProcurement: () => ({ isPending: false, mutate: vi.fn() }),
  useUploadAttachments: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useCreateOrdersFromProcurement: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('@/module/purchases/presentation/components/shared/SectionCard', () => ({
  SectionCard: ({ children }: { children: ReactNode }) => <section>{children}</section>,
}));
vi.mock('@/module/purchases/presentation/components/shared/ReasonModal', () => ({
  ReasonModal: () => null,
}));
vi.mock('./ApprovedDialog', () => ({ ApprovedDialog: () => null }));
vi.mock('./BiddingForm', () => ({
  BiddingForm: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('./SwitchToSingleDialog', () => ({ SwitchToSingleDialog: () => null }));
vi.mock('./ProcurementFormBody', () => ({
  ProcurementFormBody: ({ ready, localErrors }: { ready: boolean; localErrors: string[] }) => (
    <div>
      <output data-testid="submit-ready">{String(ready)}</output>
      <output data-testid="submit-errors">{localErrors.join(', ')}</output>
    </div>
  ),
}));
vi.mock('./SingleVendorForm', () => ({ SingleVendorForm: () => null }));
vi.mock('./OrdersCard', () => ({ OrdersCard: () => null }));
vi.mock('./ProcurementRouteCard', () => ({ ProcurementRouteCard: () => null }));
vi.mock('./ProcurementSteps', () => ({ ProcurementSteps: () => null }));
vi.mock('./QuoteDetailModal', () => ({ QuoteDetailModal: () => null }));
vi.mock('./QuoteModal', () => ({ QuoteModal: () => null }));
vi.mock('./QuotesTable', () => ({ QuotesTable: () => null }));
vi.mock('@/module/purchases/presentation/components/shared/format', () => ({
  formatAmount: (amount: number) => String(amount),
}));

const quote = (scores: Quote['scores']): Quote => ({
  id: 'quote-1',
  vendor: { id: 'vendor-1', name: 'Vendor 1', paymentTermDays: null, npwp: null },
  number: 'QT-1',
  validUntil: null,
  description: '',
  attachments: [
    {
      id: 'file-1',
      name: 'quote.pdf',
      url: '/quote.pdf',
      mimeType: 'application/pdf',
      kind: 'OTHER',
      kindLabel: '',
    },
  ],
  paymentTermId: 'term-1',
  term: null,
  leadDays: null,
  warranty: '',
  withReceipt: false,
  isPriceIncludeTax: false,
  discountType: 'nominal',
  discountValue: 0,
  discountAmount: 0,
  shippingAmount: 0,
  lines: [],
  scores,
});

const procurement = (overrides: Partial<Procurement> = {}): Procurement => {
  const savedQuote = quote({ price: null, spec: null, delivery: null, term: null });
  return {
    route: 'BIDDING',
    rejectKind: null,
    revisionNote: '',
    rejections: [],
    rejectedWinners: [],
    status: 'DRAFT',
    singleReason: '',
    belowMinQuotesReason: '',
    winnerId: null,
    reason: '',
    negotiationNote: '',
    negotiationAttachments: [],
    quotes: [savedQuote],
    totals: {
      [savedQuote.id]: {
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
    cheapestVendorId: null,
    estimatedValue: 1000,
    minQuotes: 1,
    biddingNumber: 'BID-1',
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
    ...overrides,
  };
};

const request = (value: Procurement) =>
  ({
    id: 'request-1',
    procurement: value,
    items: [],
    orders: [],
    readyForOrder: false,
  }) as unknown as PurchaseRequest;

const rights = { fill: true, createOrder: false, approve: false };

describe('ProcurementPanel', () => {
  it('shows backend submit errors while the quote minimum hides the form', () => {
    const value = procurement({
      minQuotes: 2,
      submitErrors: ['Backend blocks submission until the order is ready'],
    });

    render(<ProcurementPanel request={request(value)} rights={rights} />);

    expect(
      screen.getByText('Backend blocks submission until the order is ready')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('submit-ready')).not.toBeInTheDocument();
  });

  it('keeps bidding submit disabled until all four scores are present', () => {
    const incomplete = procurement();
    const { rerender } = render(<ProcurementPanel request={request(incomplete)} rights={rights} />);

    expect(screen.getByTestId('submit-ready')).toHaveTextContent('false');

    const complete = procurement({
      quotes: [quote({ price: 5, spec: 4, delivery: 3, term: 2 })],
    });
    rerender(<ProcurementPanel request={request(complete)} rights={rights} />);

    expect(screen.getByTestId('submit-ready')).toHaveTextContent('true');
  });
});
