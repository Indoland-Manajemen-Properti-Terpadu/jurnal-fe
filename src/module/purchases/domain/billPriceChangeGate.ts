import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';

export interface BillPriceChangeGateInput {
  source: BillSource;
  orderIds: string[];
  previewReady: boolean;
  priceChangePending: boolean;
  advanceOnly?: boolean;
  advanceOnlySourceEligible?: boolean;
  advanceOnlyPreviewEligible?: boolean;
}

export interface BillPriceChangeGate {
  priceChangePending: boolean;
  splitOrders: boolean;
  canSave: boolean;
  canRequest: boolean;
}

/** Keeps a PO/SPK bill behind a fresh server preview and its price-change decision. */
export const billPriceChangeGate = ({
  source,
  orderIds,
  previewReady,
  priceChangePending,
  advanceOnly = false,
  advanceOnlySourceEligible = false,
  advanceOnlyPreviewEligible = false,
}: BillPriceChangeGateInput): BillPriceChangeGate => {
  if (source === 'MANUAL') {
    return {
      priceChangePending: false,
      splitOrders: false,
      canSave: true,
      canRequest: false,
    };
  }

  const uniqueOrderIds = [...new Set(orderIds.filter(Boolean))];
  const splitOrders = uniqueOrderIds.length > 1;
  const canProceed = previewReady && !priceChangePending && uniqueOrderIds.length > 0;
  const canRequestAdvanceOnly =
    !advanceOnly ||
    (source === 'ORDER' && previewReady && advanceOnlySourceEligible && advanceOnlyPreviewEligible);

  return {
    priceChangePending,
    splitOrders,
    canSave: canProceed,
    canRequest: canRequestAdvanceOnly && !priceChangePending && uniqueOrderIds.length === 1,
  };
};
