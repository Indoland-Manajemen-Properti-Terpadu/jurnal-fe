import { billItemsFor, estimateBill } from '@/module/purchases/domain/billSources';
import { toBillSource } from './billSourceMappers';
import type { BillSourceDto } from './billSourceDto';

const dto = (overrides: Partial<BillSourceDto> = {}): BillSourceDto =>
  ({
    id: 'po1',
    transactionNumber: 'SPK/2026/11/0005',
    transactionDate: '2026-11-24T00:00:00.000Z',
    vendor: { id: 'v1', displayName: 'PT Geruite' },
    ...overrides,
  }) as unknown as BillSourceDto;

describe('toBillSource, advance flags', () => {
  it('marks an order that still has an open advance line, and the one the page was opened for', () => {
    const doc = toBillSource(dto({ hasAdvance: true, selected: true }));

    expect(doc).toMatchObject({ hasAdvance: true, selected: true });
  });

  it('treats a source that says nothing as having no advance and not selected', () => {
    expect(toBillSource(dto())).toMatchObject({ hasAdvance: false, selected: false });
  });

  it('maps the explicit CBD eligibility field and keeps missing values closed', () => {
    expect(toBillSource(dto({ advanceOnlyPriceChangeEligible: true }))).toMatchObject({
      advanceOnlyPriceChangeEligible: true,
    });
    expect(toBillSource(dto({ advanceOnlyPriceChangeEligible: false }))).toMatchObject({
      advanceOnlyPriceChangeEligible: false,
    });
    expect(toBillSource(dto())).toMatchObject({ advanceOnlyPriceChangeEligible: false });
  });

  it('shows CBD goods while billing the single advance item', () => {
    const doc = toBillSource(
      dto({
        lines: [
          {
            purchaseOrderItem: 'legacy-advance',
            description: 'Uang muka 100%',
            open: 1,
            unitPrice: 805_000,
            displayItem: {
              description: 'Plastik Sampah',
              quantity: 35,
              unit: 'Pack',
              unitPrice: 23_000,
              amount: 805_000,
              physicalItemId: 'physical-1',
              billingItemId: 'advance-1',
              billingQuantity: 1,
            },
          },
        ],
      })
    );

    expect(estimateBill([doc]).rows[0].displayItem).toMatchObject({
      description: 'Plastik Sampah',
      quantity: 35,
      unitPrice: 23_000,
    });
    expect(billItemsFor('ORDER', [doc], {})).toEqual([
      {
        purchaseOrder: 'po1',
        purchaseOrderItem: 'advance-1',
        quantity: 1,
      },
    ]);
  });
});
