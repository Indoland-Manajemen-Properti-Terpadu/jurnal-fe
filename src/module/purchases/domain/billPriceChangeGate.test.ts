import { describe, expect, it } from 'vitest';
import { billPriceChangeGate } from '@/module/purchases/domain/billPriceChangeGate';

describe('billPriceChangeGate', () => {
  const base = {
    source: 'RECEIPT' as const,
    orderIds: ['po-1'],
    previewReady: true,
    priceChangePending: false,
  };

  it('allows saving a bill and requesting a price change without a total comparison', () => {
    expect(billPriceChangeGate(base)).toEqual({
      priceChangePending: false,
      splitOrders: false,
      canSave: true,
      canRequest: true,
    });
  });

  it('allows saving a multi-order bill but reserves price changes for one order at a time', () => {
    expect(billPriceChangeGate({ ...base, orderIds: ['po-1', 'po-2'] })).toEqual({
      priceChangePending: false,
      splitOrders: true,
      canSave: true,
      canRequest: false,
    });
  });

  it('blocks saving while the preview is stale but keeps the price request available', () => {
    expect(billPriceChangeGate({ ...base, previewReady: false })).toMatchObject({
      canSave: false,
      canRequest: true,
    });
  });

  it('blocks a bill while a price change is pending approval', () => {
    expect(billPriceChangeGate({ ...base, priceChangePending: true })).toMatchObject({
      canSave: false,
      canRequest: false,
      priceChangePending: true,
    });
  });

  it('allows a DP bill to save but does not offer a PO/SPK price change', () => {
    expect(
      billPriceChangeGate({
        ...base,
        source: 'ORDER',
        advanceOnly: true,
      })
    ).toMatchObject({ canSave: true, canRequest: false });
  });

  it('allows an ADVANCE-only price change only when both ORDER and preview mark CBD eligibility', () => {
    const advanceOnly = { ...base, source: 'ORDER' as const, advanceOnly: true };

    expect(
      billPriceChangeGate({
        ...advanceOnly,
        advanceOnlySourceEligible: true,
        advanceOnlyPreviewEligible: true,
      })
    ).toMatchObject({ canSave: true, canRequest: true });

    expect(
      billPriceChangeGate({
        ...advanceOnly,
        advanceOnlySourceEligible: false,
        advanceOnlyPreviewEligible: true,
      })
    ).toMatchObject({ canRequest: false });

    expect(
      billPriceChangeGate({
        ...advanceOnly,
        advanceOnlySourceEligible: true,
        advanceOnlyPreviewEligible: false,
      })
    ).toMatchObject({ canRequest: false });
  });

  it('keeps the ADVANCE-only request closed when eligibility is missing or its preview is stale', () => {
    const advanceOnly = { ...base, source: 'ORDER' as const, advanceOnly: true };

    expect(billPriceChangeGate(advanceOnly)).toMatchObject({ canRequest: false });
    expect(
      billPriceChangeGate({
        ...advanceOnly,
        previewReady: false,
        advanceOnlySourceEligible: true,
        advanceOnlyPreviewEligible: true,
      })
    ).toMatchObject({ canRequest: false });
  });

  it('keeps manual bills independent from an order preview', () => {
    expect(
      billPriceChangeGate({
        source: 'MANUAL',
        orderIds: [],
        previewReady: false,
        priceChangePending: false,
      })
    ).toMatchObject({ canSave: true, canRequest: false });
  });
});
