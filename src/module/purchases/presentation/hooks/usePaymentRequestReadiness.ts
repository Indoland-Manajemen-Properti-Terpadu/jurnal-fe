import { useQueries } from '@tanstack/react-query';
import { fetchContact, type Contact } from '@/module/contacts';
import {
  hasVendorBankAccount,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';

export interface PaymentRequestReadiness {
  missingProforma: boolean;
  missingVendors: Contact[];
  bankCheckIncomplete: boolean;
  bankCheckPending: boolean;
  bankCheckFailed: boolean;
  vendorBankLabel?: string;
}

/** Checks the draft's submission prerequisites and exposes the single-vendor bank reference. */
export const usePaymentRequestReadiness = (
  doc: PaymentRequest | undefined,
  canSubmit: boolean,
  showBankLabel: boolean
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
      enabled: canSubmit || (showBankLabel && id === doc?.vendor?.id),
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

  const vendorIndex = vendorIds.findIndex((id) => id === doc?.vendor?.id);
  const bankAccounts =
    (vendorIndex >= 0 ? contacts[vendorIndex]?.data?.bankAccounts : undefined) ?? [];
  const completeAccounts = bankAccounts.filter((account) => hasVendorBankAccount([account]));
  const vendorBankLabel =
    showBankLabel && completeAccounts.length === 1
      ? `${completeAccounts[0].bankName} ${completeAccounts[0].accountNumber} a.n. ${completeAccounts[0].accountHolder}`
      : undefined;

  return {
    missingProforma,
    missingVendors,
    bankCheckIncomplete,
    bankCheckPending,
    bankCheckFailed,
    vendorBankLabel,
  };
};
