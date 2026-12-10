import { useQueries } from '@tanstack/react-query';
import { fetchContact, type Contact } from '@/module/contacts';
import {
  hasVendorBankAccount,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';
import { usePaymentRequestFundingOptions } from '@/module/purchases/presentation/hooks/usePurchaseQueries';

export interface PaymentRequestReadiness {
  missingProforma: boolean;
  missingVendors: Contact[];
  bankCheckIncomplete: boolean;
  bankCheckPending: boolean;
  bankCheckFailed: boolean;
  fundingAccountMissing: boolean;
  paymentScheduleMissing: boolean;
  fundingInsufficient: boolean;
  fundingCheckPending: boolean;
  fundingCheckFailed: boolean;
  fundingShortage: number;
}

/** Checks the draft's submission prerequisites before it can be sent for approval. */
export const usePaymentRequestReadiness = (
  doc: PaymentRequest | undefined,
  canSubmit: boolean
): PaymentRequestReadiness => {
  const vendorIds = [
    ...new Set(
      doc?.vendorTotals.length
        ? doc.vendorTotals.map((item) => item.vendorId)
        : doc?.vendor
          ? [doc.vendor.id]
          : []
    ),
  ].filter(Boolean);
  const contacts = useQueries({
    queries: vendorIds.map((id) => ({
      queryKey: ['purchase-vendor-bank', id],
      queryFn: () => fetchContact(id),
      enabled: canSubmit,
      staleTime: 0,
    })),
  });
  const missingVendors = canSubmit
    ? contacts.flatMap((query) =>
        query.data && !hasVendorBankAccount(query.data.bankAccounts) ? [query.data] : []
      )
    : [];
  const bankCheckFailed = canSubmit && (vendorIds.length === 0 || contacts.some((q) => q.isError));
  const bankCheckPending = canSubmit && contacts.some((q) => q.isPending);
  const bankCheckIncomplete =
    canSubmit && (bankCheckFailed || bankCheckPending || missingVendors.length > 0);
  const missingProforma = Boolean(
    canSubmit && doc?.kind === 'DP' && doc.status === 'DRAFT' && doc.attachments.length === 0
  );
  const shouldCheckFunding = Boolean(canSubmit && doc?.status === 'DRAFT');
  const fundingOptions = usePaymentRequestFundingOptions(doc?.amount ?? 0, shouldCheckFunding);
  const chosenFunding = fundingOptions.data?.accounts.find(
    (option) => option.account.id === doc?.depositAccountId
  );
  const fundingAccountMissing = Boolean(shouldCheckFunding && !doc?.depositAccountId);
  const paymentScheduleMissing = Boolean(shouldCheckFunding && !doc?.paymentSchedule);
  const fundingCheckPending = shouldCheckFunding && fundingOptions.isPending;
  const fundingCheckFailed = shouldCheckFunding && fundingOptions.isError;
  const fundingInsufficient = Boolean(
    shouldCheckFunding &&
    doc?.depositAccountId &&
    !fundingCheckPending &&
    !fundingCheckFailed &&
    !chosenFunding?.sufficient
  );

  return {
    missingProforma,
    missingVendors,
    bankCheckIncomplete,
    bankCheckPending,
    bankCheckFailed,
    fundingAccountMissing,
    paymentScheduleMissing,
    fundingInsufficient,
    fundingCheckPending,
    fundingCheckFailed,
    fundingShortage: chosenFunding?.shortage ?? doc?.funding?.shortage ?? 0,
  };
};
