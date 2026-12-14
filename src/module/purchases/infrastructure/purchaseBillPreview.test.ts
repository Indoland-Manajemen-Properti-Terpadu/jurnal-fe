import { describe, expect, it } from 'vitest';
import { toBillPreview } from '@/module/purchases/infrastructure/purchaseBillPreview';

describe('toBillPreview', () => {
  it('keeps server precision and pending price-change context', () => {
    expect(
      toBillPreview({
        total: 1_100_000,
        finalAmount: 1_078_000,
        precision: 2,
        priceChangePending: true,
        pendingPriceChange: {
          id: 'change-1',
          purchaseOrder: { id: 'order-1', transactionNumber: 'PO-001' },
        },
      })
    ).toMatchObject({
      total: 1_100_000,
      precision: 2,
      priceChangePending: true,
      pendingPriceChange: { id: 'change-1', purchaseOrderId: 'order-1' },
    });
  });

  it('maps advance offsets, applications, and server stage labels without recalculating them', () => {
    const advanceApplications = [{ source: 'ADVANCE', amount: 125_000 }];
    const paymentStages = [{ label: 'Termin 1 dari 3', sequence: 1, sequenceCount: 3 }];
    expect(
      toBillPreview({
        finalAmount: 875_000,
        retentionAmount: 30_000,
        advanceDeductionAmount: 125_000,
        payableAfterAdvance: 750_000,
        advanceApplications,
        paymentStages,
      })
    ).toMatchObject({
      finalAmount: 875_000,
      retentionAmount: 30_000,
      advanceDeductionAmount: 125_000,
      payableAfterAdvance: 750_000,
      advanceApplications,
      paymentStages,
    });
  });

  it('does not invent a total or precision when the server omits them', () => {
    expect(toBillPreview({})).toMatchObject({ total: null, precision: null });
  });

  it('maps no active price-change request to null', () => {
    expect(
      toBillPreview({
        total: 10,
        precision: 0,
        priceChangePending: false,
        pendingPriceChange: null,
      })
    ).toMatchObject({ priceChangePending: false, pendingPriceChange: null });
  });

  it('maps only the explicit preview CBD eligibility flag', () => {
    expect(toBillPreview({ advanceOnlyPriceChangeEligible: true })).toMatchObject({
      advanceOnlyPriceChangeEligible: true,
    });
    expect(toBillPreview({})).toMatchObject({ advanceOnlyPriceChangeEligible: false });
  });

  it('groups signed item tax details for the bill preview', () => {
    expect(
      toBillPreview({
        items: [
          {
            taxDetails: [
              {
                tax: { id: 'ppn', name: 'PPN' },
                rate: 12,
                dppAmount: 110_000,
                impact: 'add',
                amount: 13_200,
              },
            ],
          },
          {
            taxDetails: [
              {
                tax: { id: 'ppn', name: 'PPN' },
                rate: 12,
                dppAmount: 220_000,
                impact: 'add',
                amount: 26_400,
              },
              {
                tax: { id: 'pph', name: 'PPh' },
                rate: 2,
                dppAmount: 220_000,
                impact: 'deduct',
                amount: -4_400,
              },
            ],
          },
        ],
      }).taxDetails
    ).toMatchObject([
      { id: 'ppn', dppAmount: 330_000, amount: 39_600 },
      { id: 'pph', dppAmount: 220_000, amount: -4_400 },
    ]);
  });
});
