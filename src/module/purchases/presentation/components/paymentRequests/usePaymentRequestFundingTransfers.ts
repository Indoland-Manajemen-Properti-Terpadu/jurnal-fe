import { useMemo } from 'react';
import { emptyHistoryFilters, useJournalHistory } from '@/module/journal-entries';
import {
  eligiblePaymentRequestFundingTransfers,
  type PaymentRequestFundingTransfer,
} from '@/module/purchases/domain/paymentRequest';

export const usePaymentRequestFundingTransfers = (
  depositAccountId: string,
  existingTransfers: PaymentRequestFundingTransfer[] = []
) => {
  const filters = useMemo(
    () => ({
      ...emptyHistoryFilters(),
      limit: 100,
      status: ['ACTIVE'] as ['ACTIVE'],
      type: 'TRANSFER_MONEY' as const,
    }),
    []
  );
  const journals = useJournalHistory(filters, Boolean(depositAccountId));
  const transfers = useMemo(() => {
    const eligible = eligiblePaymentRequestFundingTransfers(
      journals.data?.entries ?? [],
      depositAccountId
    );
    const byId = new Map(eligible.map((transfer) => [transfer.journalId, transfer]));
    existingTransfers
      .filter((transfer) => transfer.status === 'ACTIVE')
      .forEach((transfer) => byId.set(transfer.journalId, transfer));
    return [...byId.values()];
  }, [depositAccountId, existingTransfers, journals.data?.entries]);

  return { transfers, isLoading: journals.isLoading, isError: journals.isError };
};
