import {
  canArchiveAccount,
  canEditAccount,
  canDeleteAccount,
  deleteBlockReason,
  validateAccountCodePrefix,
  getCategoryPrefix,
  hasValidName,
  isAccountSelectable,
  isCashBankCategory,
  isHierarchyAndAccessValid,
  resolveEffectiveDebit,
  validateAccountCategory,
  validateAccountCode,
  validateCreateName,
  validateEditName,
} from './accountRules';

describe('I5 contra flip when creating an account (characterization)', () => {
  it('uses the category flag and defaults to debit when unset', () => {
    expect(resolveEffectiveDebit(true, false)).toBe(true);
    expect(resolveEffectiveDebit(false, false)).toBe(false);
    expect(resolveEffectiveDebit(undefined, false)).toBe(true);
  });

  it('flips the side for a contra account', () => {
    expect(resolveEffectiveDebit(true, true)).toBe(false);
    expect(resolveEffectiveDebit(false, true)).toBe(true);
    expect(resolveEffectiveDebit(undefined, true)).toBe(false);
  });

  it('has no keyword fallback: a credit named category without a flag stays debit', () => {
    expect(resolveEffectiveDebit(undefined, false)).toBe(true);
  });
});

describe('I6 category prefix map in AddAccountJournal (characterization)', () => {
  const prefix = (categoryID: string, name = '') => getCategoryPrefix({ categoryID, name });

  it('returns an empty prefix without a category', () => {
    expect(getCategoryPrefix(undefined)).toBe('');
  });

  it.each([
    ['BLN', '', '8'],
    ['PLN', '', '7'],
    ['BEB', '', '6'],
    ['HPP', '', '5'],
    ['PEN', '', '4'],
    ['EKU', '', '3'],
    ['AH', '', '2'],
    ['KLL', '', '2'],
    ['KJP', '', '2'],
    ['KB', 'Kas & Bank', '1'],
  ])('maps code %s to %s', (code, name, expected) => {
    expect(prefix(code, name)).toBe(expected);
  });

  it.each([
    ['Beban Lain-lain', '8'],
    ['Pendapatan Lain', '7'],
    ['Beban Gaji', '6'],
    ['Biaya Umum', '6'],
    ['Harga Pokok Penjualan', '5'],
    ['Pokok Penjualan', '5'],
    ['Pendapatan Usaha', '4'],
    ['Ekuitas', '3'],
    ['Modal Disetor', '3'],
    ['Hutang Usaha', '2'],
    ['Kewajiban Lancar', '2'],
    ['Liabilitas', '2'],
    ['Aset Tetap', '1'],
  ])('maps the name %s to %s when the code is unknown', (name, expected) => {
    expect(prefix('XXX', name)).toBe(expected);
  });

  it('matches the code case-insensitively and prefers the more specific name', () => {
    expect(prefix('beb')).toBe('6');
    expect(prefix('XXX', 'Beban Lain')).toBe('8');
  });
});

describe('I6 validation rules', () => {
  it('create needs a name of at least 3 characters after trimming', () => {
    expect(validateCreateName('ab')).toBe('validation.nameMin');
    expect(validateCreateName('  ab  ')).toBe('validation.nameMin');
    expect(validateCreateName('abc')).toBeNull();
    expect(validateCreateName('a'.repeat(256))).toBe('validation.nameMax');
    expect(hasValidName('abc', 3)).toBe(true);
    expect(hasValidName(' ab ', 3)).toBe(false);
  });

  it('edit only needs a non-empty name', () => {
    expect(validateEditName('   ')).toBe('validation.nameRequired');
    expect(validateEditName('K')).toBeNull();
    expect(validateEditName('a'.repeat(256))).toBe('validation.nameMax');
  });

  it('requires code and category', () => {
    expect(validateAccountCode(' ')).toBe('validation.codeRequired');
    expect(validateAccountCode('1-10001')).toBeNull();
    expect(validateAccountCategory('')).toBe('validation.categoryRequired');
    expect(validateAccountCategory('c1')).toBeNull();
  });

  it('a Sub account requires a head account', () => {
    const base = {
      accountType: 'SubAccount',
      headAccountId: null,
      accessScope: 'AllUsers',
      specialUsersCount: 0,
      certainRolesCount: 0,
    };
    expect(isHierarchyAndAccessValid(base)).toBe(false);
    expect(isHierarchyAndAccessValid({ ...base, headAccountId: 'h1' })).toBe(true);
  });

  it('a single or sub account with a restricted scope needs members; a header ignores the scope', () => {
    const single = {
      accountType: 'SingleAccount',
      headAccountId: null,
      accessScope: 'SpecialUsers',
      specialUsersCount: 0,
      certainRolesCount: 2,
    };
    expect(isHierarchyAndAccessValid(single)).toBe(false);
    expect(isHierarchyAndAccessValid({ ...single, specialUsersCount: 1 })).toBe(true);
    expect(isHierarchyAndAccessValid({ ...single, accessScope: 'CertainRoles' })).toBe(true);
    expect(
      isHierarchyAndAccessValid({ ...single, accessScope: 'CertainRoles', certainRolesCount: 0 })
    ).toBe(false);
    expect(isHierarchyAndAccessValid({ ...single, accountType: 'HeaderAccount' })).toBe(true);
  });

  it('a sub account with a restricted scope also needs members', () => {
    const sub = {
      accountType: 'SubAccount',
      headAccountId: 'h1',
      accessScope: 'SpecialUsers',
      specialUsersCount: 0,
      certainRolesCount: 0,
    };
    expect(isHierarchyAndAccessValid(sub)).toBe(false);
    expect(isHierarchyAndAccessValid({ ...sub, specialUsersCount: 1 })).toBe(true);
    expect(isHierarchyAndAccessValid({ ...sub, accessScope: 'AllUsers' })).toBe(true);
  });
});

describe('I6 cash/bank auto flag', () => {
  it('is on for code KB or a name containing kas or bank', () => {
    expect(isCashBankCategory({ categoryID: 'KB', name: 'Apa saja' })).toBe(true);
    expect(isCashBankCategory({ categoryID: 'X', name: 'Kas Kecil' })).toBe(true);
    expect(isCashBankCategory({ categoryID: 'X', name: 'Rekening BANK' })).toBe(true);
  });

  it('is off otherwise and without a category', () => {
    expect(isCashBankCategory({ categoryID: 'kb', name: 'Pendapatan' })).toBe(false);
    expect(isCashBankCategory({ categoryID: 'PEN', name: 'Pendapatan' })).toBe(false);
    expect(isCashBankCategory(undefined)).toBe(false);
  });
});

describe('I7 locked account predicates', () => {
  it('a locked account cannot be selected, deleted, archived or edited', () => {
    expect(isAccountSelectable({ isLocked: true })).toBe(false);
    expect(canDeleteAccount({ isLocked: true })).toBe(false);
    expect(canArchiveAccount({ isLocked: true })).toBe(false);
    expect(canEditAccount({ isLocked: true })).toBe(false);
  });

  it('does not select or archive account heads, referenced accounts, or accounts with balances', () => {
    expect(isAccountSelectable({ isHead: true })).toBe(false);
    expect(isAccountSelectable({ isInUse: true })).toBe(false);
    expect(deleteBlockReason({ isInUse: true })).toBe('inUse');
    expect(canArchiveAccount({ isInUse: true })).toBe(false);
    expect(canArchiveAccount({ amount: 1 })).toBe(false);
    expect(canArchiveAccount({ amount: 0.001 })).toBe(false);
    expect(deleteBlockReason({ amount: 0.001 })).toBe('hasBalance');
    expect(isAccountSelectable({ amount: 0.001 })).toBe(false);
    expect(canArchiveAccount({ amount: 0 })).toBe(true);
    expect(canArchiveAccount({ isLocked: 'false' })).toBe(true);
  });

  it('an open account can', () => {
    expect(isAccountSelectable({ isLocked: false })).toBe(true);
    expect(isAccountSelectable({})).toBe(true);
    expect(canDeleteAccount({})).toBe(true);
    expect(canArchiveAccount({ isLocked: false })).toBe(true);
    expect(canEditAccount({ isLocked: false })).toBe(true);
    expect(canEditAccount({})).toBe(true);
  });
});

describe('code prefix and delete block', () => {
  const beban = { categoryID: 'BOP', name: 'Beban' };

  it('rejects a code whose first digit is not the class of the category', () => {
    expect(validateAccountCodePrefix('1-99901', beban)).toBe('validation.codePrefix');
    expect(validateAccountCodePrefix('6-10099', beban)).toBeNull();
    expect(validateAccountCodePrefix('', beban)).toBeNull();
    expect(validateAccountCodePrefix('1-99901', undefined)).toBeNull();
  });

  it('keeps an account with sub accounts or a balance, and a locked one', () => {
    expect(deleteBlockReason({ isLocked: true })).toBe('locked');
    expect(deleteBlockReason({ subAccount: [{}], amount: 0 })).toBe('hasSubAccounts');
    expect(deleteBlockReason({ subAccount: [], amount: 4167666 })).toBe('hasBalance');
    expect(deleteBlockReason({ subAccount: [], amount: 0 })).toBeNull();
    expect(canDeleteAccount({})).toBe(true);
  });
});
