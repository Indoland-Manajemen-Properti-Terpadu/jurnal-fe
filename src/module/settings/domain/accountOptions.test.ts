import { buildAccountOptions, filterTaxAccountOptions } from './accountOptions';

describe('buildAccountOptions', () => {
  it('labels an account with its number and name', () => {
    expect(buildAccountOptions([{ id: 'a', accountNumber: '1-1000', name: 'Kas' }])).toEqual([
      { value: 'a', label: '1-1000 - Kas' },
    ]);
  });

  it('leaves out the number when the account has none', () => {
    expect(buildAccountOptions([{ id: 'a', name: 'Kas' }])).toEqual([{ value: 'a', label: 'Kas' }]);
  });

  it('appends the suffix the caller derives from the account', () => {
    const options = buildAccountOptions(
      [{ id: 'a', accountNumber: '1-1000', name: 'Kas', type: 'Aset' }],
      (account) => ` (${account.type})`
    );

    expect(options[0].label).toBe('1-1000 - Kas (Aset)');
  });

  it('keeps the first of duplicate ids and skips entries without an id', () => {
    const options = buildAccountOptions([
      { id: 'a', name: 'Kas' },
      { id: 'a', name: 'Kas lagi' },
      { name: 'Tanpa id' },
      null,
    ]);

    expect(options).toEqual([{ value: 'a', label: 'Kas' }]);
  });

  it('omits archived, deleted, header, and non-postable accounts from choices', () => {
    expect(
      buildAccountOptions([
        { id: 'archived', name: 'Arsip', isArchived: true },
        { id: 'deleted', name: 'Hapus', deleted: true },
        { id: 'header', name: 'Induk', isHead: true },
        { id: 'not-postable', name: 'Header', isPostable: false },
        { id: 'active', name: 'Aktif', category: { categoryID: 'KB' } },
      ])
    ).toEqual([{ value: 'active', label: 'Aktif', categoryID: 'KB' }]);
  });

  it('preserves a category ID returned at the top level of the account DTO', () => {
    expect(buildAccountOptions([{ id: 'cash', name: 'Kas', categoryID: 'KB' }])).toEqual([
      { value: 'cash', label: 'Kas', categoryID: 'KB' },
    ]);
  });

  it('excludes blocked tax categories while keeping BLN eligible', () => {
    const options = [
      { value: 'kb', label: 'Kas', categoryID: 'KB' },
      { value: 'eku', label: 'Ekuitas', categoryID: 'EKU' },
      { value: 'pdp', label: 'Pendapatan', categoryID: 'PDP' },
      { value: 'pln', label: 'Pendapatan Lain', categoryID: 'PLN' },
      { value: 'da', label: 'Dana', categoryID: 'DA' },
      { value: 'bln', label: 'Biaya', categoryID: 'BLN' },
    ];

    expect(filterTaxAccountOptions(options).map((option) => option.value)).toEqual(['bln']);
  });

  it('keeps an existing blocked tax account visible but disabled', () => {
    const all = buildAccountOptions([
      { id: 'old', name: 'Kas lama', categoryID: 'KB' },
      { id: 'bln', name: 'Biaya', categoryID: 'BLN' },
    ]);

    expect(filterTaxAccountOptions(all, 'old')).toEqual([
      { value: 'bln', label: 'Biaya', categoryID: 'BLN' },
      { value: 'old', label: 'Kas lama', categoryID: 'KB', disabled: true },
    ]);
  });

  it('flattens nested subAccount entries and inherits parent category when missing', () => {
    const options = buildAccountOptions(
      [
        {
          id: 'parent',
          accountNumber: '2-30000',
          name: 'Kewajiban Jangka Pendek',
          category: { name: 'Liabilitas' },
          categoryID: 'KLL',
          subAccount: [
            {
              id: 'child',
              accountNumber: '2-30001',
              name: 'Deposit Fit Out',
            },
          ],
        },
      ],
      (account) => ` (${account.category?.name ?? 'Akun'})`
    );

    expect(options).toEqual([
      { value: 'child', label: '2-30001 - Deposit Fit Out (Liabilitas)', categoryID: 'KLL' },
    ]);
  });
});
