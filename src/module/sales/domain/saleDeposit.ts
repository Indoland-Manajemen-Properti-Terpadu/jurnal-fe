export interface DepositSourceAccount {
  id: string;
  name: string;
  accountNumber?: string;
}

export interface DepositOption {
  value: string;
  label: string;
}

const toOption = (account: DepositSourceAccount): DepositOption => ({
  value: account.id,
  label: `${account.accountNumber || ''} - ${account.name}`,
});

/** The API returns only active, postable customer-deposit accounts. */
export const depositAccountOptions = (accounts: DepositSourceAccount[]): DepositOption[] =>
  accounts.map(toOption);
