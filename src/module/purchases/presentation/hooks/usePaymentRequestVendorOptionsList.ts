import { useMemo } from 'react';
import type { PartyRef } from '@/module/purchases/domain/purchaseCommon';
import { usePaymentRequestVendorOptions } from '@/module/purchases/presentation/hooks/usePurchaseQueries';

/** Combine requestable settlement and advance vendors without duplicating suppliers. */
export const usePaymentRequestVendorOptionsList = (isAdvance: boolean) => {
  const regular = usePaymentRequestVendorOptions('REGULAR', !isAdvance);
  const advance = usePaymentRequestVendorOptions('ADVANCE');
  const options = useMemo(() => {
    const vendorsById = new Map<string, Pick<PartyRef, 'id' | 'name'>>();
    const sources = isAdvance ? [advance.data ?? []] : [regular.data ?? [], advance.data ?? []];
    for (const vendors of sources) {
      for (const vendor of vendors) {
        if (!vendorsById.has(vendor.id)) vendorsById.set(vendor.id, vendor);
      }
    }
    return Array.from(vendorsById.values());
  }, [advance.data, isAdvance, regular.data]);

  return {
    options,
    isLoading: isAdvance ? advance.isLoading : regular.isLoading || advance.isLoading,
    isError: isAdvance ? advance.isError : regular.isError || advance.isError,
  };
};
