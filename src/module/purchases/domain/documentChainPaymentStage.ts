type PaymentStageDocument = { status: string };

/** A payment stage is settled when every linked, non-void document is paid. */
export const isPaidPaymentStage = (
  bills: PaymentStageDocument[],
  requests: PaymentStageDocument[],
  vouchers: PaymentStageDocument[]
): boolean => {
  const hasPaymentDocuments = bills.length + requests.length + vouchers.length > 0;
  const paidVouchers =
    vouchers.length > 0 && vouchers.every((voucher) => voucher.status === 'PAID');

  return (
    hasPaymentDocuments &&
    bills.every((bill) => bill.status === 'PAID') &&
    requests.every(
      (request) => request.status === 'PAID' || (request.status === 'PROCESSED' && paidVouchers)
    ) &&
    vouchers.every((voucher) => voucher.status === 'PAID')
  );
};
