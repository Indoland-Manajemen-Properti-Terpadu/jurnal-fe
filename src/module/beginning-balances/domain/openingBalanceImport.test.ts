import { describe, expect, it } from 'vitest';
import { replaceOpeningRows, UnknownOpeningAccountsError } from './openingBalanceImport';
import type { OpeningRow } from './beginningBalance';

const rows: OpeningRow[] = [
  {
    id: 'a',
    accountNumber: '1-10001',
    name: 'Kas',
    normalSide: 'debit',
    isContra: false,
    debit: 100,
    credit: 0,
  },
  {
    id: 'b',
    accountNumber: '3-10000',
    name: 'Ekuitas Saldo Awal',
    normalSide: 'credit',
    isContra: false,
    debit: 0,
    credit: 100,
  },
];

describe('opening balance import replacement', () => {
  it('replaces every amount and zeros omitted accounts without changing account identity', () => {
    expect(
      replaceOpeningRows(rows, {
        replaceAll: true,
        applied: 1,
        balances: [{ account: 'a', debit: 25.5, credit: 0 }],
      })
    ).toEqual([
      { ...rows[0], debit: 25.5, credit: 0 },
      { ...rows[1], debit: 0, credit: 0 },
    ]);
  });

  it('refuses the whole replacement when an account is not in the table', () => {
    const apply = () =>
      replaceOpeningRows(rows, {
        replaceAll: true,
        applied: 2,
        balances: [
          { account: 'a', debit: 25, credit: 0 },
          { account: 'tidak-ada', debit: 250000, credit: 0 },
        ],
      });
    expect(apply).toThrow(UnknownOpeningAccountsError);
    expect(apply).toThrow(expect.objectContaining({ count: 1 }));
  });
});
