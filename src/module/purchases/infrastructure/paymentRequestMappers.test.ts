import { toPaymentRequest } from './paymentRequestMapper';
import type { PaymentRequestDto } from './paymentRequestDto';

const bill = (id: string) => ({
  id,
  transactionNumber: `FKT/${id}`,
  vendorInvoiceNumber: 'INV',
  dueDate: '2026-11-28T00:00:00.000Z',
  finalAmount: 100,
  remainingAmount: 100,
  status: 'VERIFIED',
});

const dto = (overrides: Partial<PaymentRequestDto> = {}): PaymentRequestDto =>
  ({
    id: 'pp1',
    transactionNumber: 'PP/2026/11/0006',
    transactionDate: '2026-11-25T00:00:00.000Z',
    createdBy: 'u1',
    createdAt: '2026-11-25T00:00:00.000Z',
    kind: 'SETTLEMENT',
    status: 'APPROVED',
    amount: 300,
    vendor: { id: 'v1', displayName: 'PT Alfa' },
    ...overrides,
  }) as unknown as PaymentRequestDto;

describe('toPaymentRequest, vendors', () => {
  it('is a single-vendor request by default', () => {
    const doc = toPaymentRequest(dto());

    expect(doc.isMultiVendor).toBe(false);
    expect(doc.vendorTotals).toEqual([]);
  });

  it('reads what each vendor is asked for and the voucher each one got', () => {
    const doc = toPaymentRequest(
      dto({
        isMultiVendor: true,
        vendorTotals: [
          {
            vendor: 'v1',
            vendorName: 'PT Alfa',
            amount: 100,
            billCount: 1,
            voucher: { id: 'pv1', transactionNumber: 'PV/2026/11/0001', status: 'DRAFT' },
          },
          { vendor: 'v2', vendorName: 'CV Mitra', amount: 200, billCount: 2, voucher: null },
        ],
        itemRefs: [
          { amount: 100, bill: bill('b1'), vendor: 'v1', voucher: null },
          { amount: 200, bill: bill('b2'), vendor: 'v2', voucher: null },
        ],
      } as Partial<PaymentRequestDto>)
    );

    expect(doc.isMultiVendor).toBe(true);
    expect(doc.vendorTotals).toEqual([
      {
        vendorId: 'v1',
        vendorName: 'PT Alfa',
        amount: 100,
        billCount: 1,
        voucher: { id: 'pv1', number: 'PV/2026/11/0001', status: 'DRAFT' },
      },
      { vendorId: 'v2', vendorName: 'CV Mitra', amount: 200, billCount: 2, voucher: null },
    ]);
    expect(doc.items.map((item) => item.vendorId)).toEqual(['v1', 'v2']);
  });

  it('gives a bill line the vendor of the request when the service names none', () => {
    const doc = toPaymentRequest(
      dto({ itemRefs: [{ amount: 100, bill: bill('b1') }] } as Partial<PaymentRequestDto>)
    );

    expect(doc.items[0].vendorId).toBe('v1');
  });

  it('preserves each settlement bill source stage without changing the request kind', () => {
    const doc = toPaymentRequest(
      dto({
        kind: 'SETTLEMENT',
        itemRefs: [
          { amount: 100, bill: bill('b1'), sourceStage: 'ADVANCE' },
          { amount: 100, bill: bill('b2') },
          { amount: 100, bill: bill('b3'), sourceStage: null },
          { amount: 100, bill: bill('b4'), sourceStage: 'TERM' },
        ],
      } as unknown as Partial<PaymentRequestDto>)
    );

    expect(doc.kind).toBe('SETTLEMENT');
    expect(
      doc.items.map((item) => [
        item.bill.id,
        (item as unknown as { sourceStage?: string | null }).sourceStage,
      ])
    ).toEqual([
      ['b1', 'ADVANCE'],
      ['b2', undefined],
      ['b3', null],
      ['b4', 'TERM'],
    ]);
  });
});

describe('toPaymentRequest, funding', () => {
  it('maps the source account, schedule, balance, and transfer journals', () => {
    const doc = toPaymentRequest(
      dto({
        kind: 'DP',
        paymentSchedule: '2026-12-10T00:00:00.000Z',
        depositAccount: { id: 'bank-1', name: 'BCA Kuningan', accountNumber: '1234567890' },
        funding: {
          balance: 2_000_000,
          needed: 3_000_000,
          shortage: 1_000_000,
          sufficient: false,
        },
        fundingTransferRefs: [
          {
            journal: { id: 'journal-1' },
            transactionNumber: 'JRN/2026/12/0012',
            transactionDate: '2026-12-08T00:00:00.000Z',
            createdAt: '2026-12-08T16:25:00.000Z',
            status: 'ACTIVE',
            amount: 1_000_000,
          },
        ],
      } as unknown as Partial<PaymentRequestDto>)
    );

    expect(doc).toMatchObject({
      paymentSchedule: '2026-12-10',
      depositAccountId: 'bank-1',
      depositAccount: { id: 'bank-1', name: 'BCA Kuningan', accountNumber: '1234567890' },
      funding: {
        balance: 2_000_000,
        needed: 3_000_000,
        shortage: 1_000_000,
        sufficient: false,
      },
      fundingTransferRefs: [
        {
          journalId: 'journal-1',
          transactionNumber: 'JRN/2026/12/0012',
          transactionDate: '2026-12-08T00:00:00.000Z',
          createdAt: '2026-12-08T16:25:00.000Z',
          status: 'ACTIVE',
          amount: 1_000_000,
        },
      ],
    });
  });

  it('preserves an unavailable funding balance instead of mapping it to zero', () => {
    const doc = toPaymentRequest(
      dto({ funding: { balance: null } } as unknown as Partial<PaymentRequestDto>)
    );

    expect(doc.funding?.balance).toBeNull();
  });
});
