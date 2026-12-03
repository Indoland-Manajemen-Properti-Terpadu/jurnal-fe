import { describe, expect, it } from 'vitest';
import type { SimpleAccount } from '@/module/chart-of-accounts';
import { expenseAccountOptions, isExpenseAccountSelectable } from './expenseAccountEligibility';

const account = (overrides: Partial<SimpleAccount> = {}): SimpleAccount => ({
  id: 'account-1',
  name: 'Biaya operasional',
  accountNumber: '6-10001',
  isHead: false,
  isPostable: true,
  ...overrides,
});

describe('expense account eligibility', () => {
  it('allows postable detail accounts in groups 5 and 6', () => {
    expect(isExpenseAccountSelectable(account({ accountNumber: '5-10001' }))).toBe(true);
    expect(isExpenseAccountSelectable(account({ accountNumber: '6-10001' }))).toBe(true);
  });

  it('rejects head accounts and accounts that the API marks non-postable', () => {
    expect(isExpenseAccountSelectable(account({ isHead: true }))).toBe(false);
    expect(isExpenseAccountSelectable(account({ isPostable: false }))).toBe(false);
  });

  it('rejects other account groups and excluded purchase or depreciation accounts', () => {
    expect(isExpenseAccountSelectable(account({ accountNumber: '4-10001' }))).toBe(false);
    for (const name of [
      'Beban Penyusutan',
      'Beban Amortisasi',
      'Purchase Depreciation',
      'Diskon Pembelian',
      'Retur Pembelian',
      'Purchase Discount',
      'Purchase Return',
    ]) {
      expect(isExpenseAccountSelectable(account({ name }))).toBe(false);
    }
  });

  it('builds picker options only from eligible accounts', () => {
    expect(
      expenseAccountOptions([
        account(),
        account({ id: 'head', name: 'Akun induk', isHead: true, isPostable: false }),
      ])
    ).toEqual([{ value: 'account-1', label: '6-10001 · Biaya operasional' }]);
  });
});
