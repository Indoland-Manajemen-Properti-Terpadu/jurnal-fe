import { describe, expect, it } from 'vitest';
import { depositAccountOptions, type DepositSourceAccount } from './saleDeposit';

const account = (patch: Partial<DepositSourceAccount>): DepositSourceAccount => ({
  id: 'a',
  name: 'Akun',
  accountNumber: '1-1',
  ...patch,
});

describe('depositAccountOptions', () => {
  it('formats only the postable cash and bank accounts returned by the API', () => {
    const options = depositAccountOptions([
      account({ id: 'bank', name: 'Bank BCA', accountNumber: '1-19995' }),
    ]);
    expect(options).toEqual([{ value: 'bank', label: '1-19995 - Bank BCA' }]);
  });

});
