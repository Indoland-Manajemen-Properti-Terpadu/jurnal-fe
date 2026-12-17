export const salesReturnsCredit = {
  creditUse: {
    title: 'Use customer credit',
    subtitle: '{customer} · {number}',
    available: 'Available credit',
    invoice: 'Pay invoice',
    refund: 'Refund',
    invoiceAvailable: 'Use the credit to pay one of this customer’s open invoices.',
    invoiceEmpty: 'This customer has no open invoices. The credit can be held or refunded.',
    refundHint:
      'Refunds go through a Payment Request. Credit is held until the Payment Voucher is paid.',
    continue: 'Continue',
    cancel: 'Cancel',
  },
  refund: {
    title: 'Refund return {number}',
    intro:
      'All the credit left, {credit}, is paid back to the customer from a cash or bank account.',
    account: 'Paid from account',
    accountPlaceholder: 'Choose a cash or bank account',
    fundingBalance: 'Account balance: {balance}',
    fundingShortage: 'Short by {shortage}',
    fundingLoadFailed: 'Could not load account balances. Try again.',
    date: 'Refund date',
    memo: 'Note',
    memoPlaceholder: 'Shown on the refund journal',
    submit: 'Request refund',
    bankName: 'Destination bank',
    accountNumber: 'Destination account number',
    accountHolder: 'Account holder',
    schedule: 'Payment schedule',
    reason: 'Refund reason',
    amount: 'Refund amount',
    processingHint:
      'Credit is held when the PR is submitted. Cash and the journal move when the PV is paid.',
    cancel: 'Cancel',
  },
};
