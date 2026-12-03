/** Voucher tax declarations, thresholds and Finance review, merged into `pettyCash`. */
export const pettyCashVoucherReview = {
  workspace: {
    voucherDailyLimit: 'Daily limit per payee',
    thresholdZeroHint: 'A Rp0 value applies to every voucher.',
  },
  drawer: {
    pphDeclaration: 'I declare this transaction is not subject to income tax withholding',
  },
  form: {
    taxNote: 'The tax amount is shown from the server response.',
    serverThresholdNote: 'The petty cash server determines thresholds and final decisions.',
    zeroApprovalThreshold: 'A Rp0 value means every voucher requires approval.',
    zeroAttachmentThreshold: 'A Rp0 value means every voucher requires a receipt.',
    dailyLimitServerNote: 'The server checks the daily limit of {{limit}} per payee.',
    taxInclusive: 'Tax is included in the line amount',
    taxInclusiveHint: 'The server still determines the tax amount.',
    pphDeclaration: 'I declare this transaction is not subject to income tax withholding',
    pphDeclarationHint: 'This declaration is sent with the voucher.',
    pphNotRequired: 'Declared not subject to income tax withholding',
    issues: {
      TAX_INVOICE_NEEDS_TAX: 'Select a tax code on at least one line to use a tax invoice number',
      PPH_DECLARATION_REQUIRED: 'First declare that this transaction is not subject to withholding',
    },
  },
  actions: {
    financeVerify: 'Finance verify',
    financeVerifyTitle: 'Verify voucher {{number}}?',
    financeVerifyBody: 'The voucher will be marked as reviewed by Finance.',
    financeReturn: 'Return to custodian',
    financeReturnTitle: 'Return voucher {{number}}?',
  },
  notify: {
    financeVerified: 'Voucher {{number}} was verified by Finance.',
    financeReturned: 'Voucher {{number}} was returned to the custodian.',
  },
  voucherStatuses: {
    PENDING_FINANCE_VERIFICATION: 'Awaiting Finance verification',
    FINANCE_RETURNED: 'Returned by Finance',
  },
};
