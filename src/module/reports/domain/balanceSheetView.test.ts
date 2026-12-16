import { selectBalanceSheetSections } from './balanceSheetView';
import type { BalanceSheetSectionData } from './balanceSheet.types';

const account = (accountNumber: string, balance: number) => ({
  accountId: accountNumber,
  accountNumber,
  accountName: accountNumber,
  categoryId: null,
  categoryName: null,
  balance,
});

const section = (balances: number[]): BalanceSheetSectionData => ({
  key: 'assets',
  label: 'Aset',
  total: 0,
  groups: [
    {
      key: 'current',
      label: 'Aset lancar',
      total: 0,
      accounts: balances.map((balance, index) => account(`1-${index}`, balance)),
    },
  ],
});

describe('selectBalanceSheetSections', () => {
  it('keeps positive and negative quarter-rupiah balances while hiding exact zero', () => {
    const [
      {
        groups: [{ rows }],
      },
    ] = selectBalanceSheetSections([section([0.25, -0.25, 0])], undefined, {
      search: '',
      hideZero: true,
      mode: 'rinci',
    });

    expect(rows.map((row) => row.balance)).toEqual([0.25, -0.25]);
  });

  it('keeps an account when only its comparison balance is nonzero', () => {
    const [
      {
        groups: [{ rows }],
      },
    ] = selectBalanceSheetSections([section([0])], [section([-0.25])], {
      search: '',
      hideZero: true,
      mode: 'rinci',
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].compareBalance).toBe(-0.25);
  });
});
