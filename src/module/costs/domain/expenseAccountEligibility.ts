import type { SimpleAccount } from '@/module/chart-of-accounts';

const NON_EXPENSE_ACCOUNT_NAME =
  /(penyusutan|depresiasi|amortisasi|depreciation|amortization|amortisation|diskon\s+pembelian|retur\s+pembelian|purchase\s+discount|purchase\s+return)/i;

export const isExpenseAccountSelectable = (account: SimpleAccount): boolean =>
  account.isPostable === true &&
  account.isHead !== true &&
  /^[56]-/.test(account.accountNumber) &&
  !NON_EXPENSE_ACCOUNT_NAME.test(account.name);

export const expenseAccountOptions = (accounts: SimpleAccount[]) =>
  accounts.filter(isExpenseAccountSelectable).map((account) => ({
    value: account.id,
    label: `${account.accountNumber} · ${account.name}`,
  }));
