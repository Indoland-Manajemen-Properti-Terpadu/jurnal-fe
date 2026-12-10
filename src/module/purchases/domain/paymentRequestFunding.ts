export interface PaymentRequestFundingAccount {
  id: string;
  name: string;
  accountNumber: string;
}

export interface PaymentRequestFundingOption {
  account: PaymentRequestFundingAccount;
  balance: number;
  needed: number;
  shortage: number;
  sufficient: boolean;
}

export interface PaymentRequestFundingOptions {
  precision: number;
  accounts: PaymentRequestFundingOption[];
}

export type PaymentRequestFunding = Omit<PaymentRequestFundingOption, 'account' | 'balance'> & {
  account: PaymentRequestFundingAccount | null;
  /** Older or partial detail responses may not include the balance. */
  balance: number | null;
};

export interface PaymentRequestFundingTransfer {
  journalId: string;
  transactionNumber: string;
  transactionDate: string | null;
  createdAt?: string | null;
  status: string;
  amount: number;
}

export interface PaymentRequestFundingJournalEntry {
  id: string;
  transactionNumber: string;
  transactionDate: string;
  transactionType: string;
  status: string;
  lines: { accountId: string; debit: number; credit: number }[];
}

/** A manual link must be a posted transfer into this exact cash or bank account. */
export const eligiblePaymentRequestFundingTransfers = (
  entries: PaymentRequestFundingJournalEntry[],
  depositAccountId: string
): PaymentRequestFundingTransfer[] =>
  entries.flatMap((entry) => {
    if (entry.transactionType !== 'TRANSFER_MONEY' || entry.status !== 'ACTIVE') return [];
    const received = entry.lines.filter(
      (line) => line.accountId === depositAccountId && line.debit > 0
    );
    const fromAnotherAccount = entry.lines.some(
      (line) => line.accountId !== depositAccountId && line.credit > 0
    );
    if (!fromAnotherAccount || received.length === 0) return [];
    return [
      {
        journalId: entry.id,
        transactionNumber: entry.transactionNumber,
        transactionDate: entry.transactionDate || null,
        status: entry.status,
        amount: received.reduce((total, line) => total + line.debit, 0),
      },
    ];
  });

/** A draft can be saved without cash, but it cannot be submitted until this check passes. */
export const paymentRequestFundingReady = (
  paymentSchedule: string,
  depositAccountId: string,
  options: Pick<PaymentRequestFundingOption, 'account' | 'sufficient'>[]
): boolean =>
  Boolean(
    paymentSchedule &&
    depositAccountId &&
    options.some((option) => option.account.id === depositAccountId && option.sufficient)
  );
