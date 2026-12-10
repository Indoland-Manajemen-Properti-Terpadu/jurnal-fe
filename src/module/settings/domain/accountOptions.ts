export interface AccountOption {
  value: string;
  label: string;
  categoryID?: string;
  isBankAndCash?: boolean;
  isContra?: boolean;
  isPostable?: boolean;
  disabled?: boolean;
}

export interface AccountLike {
  id?: string;
  accountNumber?: string;
  name?: string;
  type?: string;
  categoryID?: string;
  category?: { name?: string; categoryID?: string };
  isBankAndCash?: boolean;
  isContra?: boolean;
  isHead?: boolean;
  isPostable?: boolean;
  isArchived?: boolean;
  deleted?: boolean;
  subAccount?: AccountLike[];
}

const TAX_BLOCKED_CATEGORY_IDS = new Set(['KB', 'EKU', 'PDP', 'PLN', 'DA']);
const PETTY_CASH_ADVANCE_CATEGORY_IDS = new Set(['AR', 'ALL']);

/** Select accounts that can carry the advance balance in the general ledger. */
export const isPettyCashAdvanceAccountOption = (option: AccountOption): boolean =>
  PETTY_CASH_ADVANCE_CATEGORY_IDS.has(option.categoryID ?? '') &&
  option.isPostable === true &&
  !option.isContra &&
  !option.isBankAndCash &&
  !option.disabled;

/** Keep the current account visible when it has become ineligible, but prevent new use. */
export const filterPettyCashAdvanceAccountOptions = (
  options: AccountOption[],
  currentId?: string | null
): AccountOption[] => {
  const eligible = options.filter(isPettyCashAdvanceAccountOption);
  if (!currentId || eligible.some((option) => option.value === currentId)) return eligible;

  const current = options.find((option) => option.value === currentId);
  return [...eligible, { ...(current ?? { value: currentId, label: currentId }), disabled: true }];
};

/** Keeps BLN eligible for non-creditable VAT while hiding categories Jira marks as invalid. */
export const filterTaxAccountOptions = (
  eligibleOptions: AccountOption[],
  currentId?: string | null,
  allOptions: AccountOption[] = eligibleOptions
): AccountOption[] => {
  const options = eligibleOptions.filter((option) => {
    const { categoryID } = option;
    return Boolean(categoryID) && !TAX_BLOCKED_CATEGORY_IDS.has(categoryID ?? '');
  });
  if (!currentId || options.some((option) => option.value === currentId)) return options;
  const current = allOptions.find((option) => option.value === currentId);
  return [...options, { ...(current ?? { value: currentId, label: currentId }), disabled: true }];
};

/**
 * Flattens chart-of-accounts trees (including nested `subAccount` children) into select options.
 * First of a duplicate id wins; entries without an id are skipped.
 */
export const buildAccountOptions = (
  accounts: unknown[],
  suffixOf: (account: AccountLike) => string = () => ''
): AccountOption[] => {
  const options = new Map<string, AccountOption>();

  const visit = (
    entries: unknown[],
    inherited?: Pick<AccountLike, 'type' | 'category' | 'categoryID' | 'isBankAndCash' | 'isContra'>
  ) => {
    entries.forEach((entry) => {
      const raw = entry as AccountLike | null;
      if (!raw) return;
      const account: AccountLike = {
        ...raw,
        type: raw.type ?? inherited?.type,
        categoryID: raw.categoryID ?? inherited?.categoryID,
        category: raw.category ?? inherited?.category,
        isBankAndCash: raw.isBankAndCash ?? inherited?.isBankAndCash,
        isContra: raw.isContra ?? inherited?.isContra,
      };
      const hasChildren = Array.isArray(raw.subAccount) && raw.subAccount.length > 0;
      const eligible =
        !account.deleted &&
        !account.isArchived &&
        account.isPostable !== false &&
        !account.isHead &&
        !hasChildren;
      if (account.id && eligible && !options.has(account.id)) {
        const option: AccountOption = {
          value: account.id,
          label: `${account.accountNumber ? `${account.accountNumber} - ` : ''}${account.name}${suffixOf(account)}`,
        };
        const categoryID = account.categoryID ?? account.category?.categoryID;
        if (categoryID) option.categoryID = categoryID;
        if (account.isBankAndCash !== undefined) option.isBankAndCash = account.isBankAndCash;
        if (account.isContra !== undefined) option.isContra = account.isContra;
        if (account.isPostable !== undefined) option.isPostable = account.isPostable;
        options.set(account.id, option);
      }
      if (Array.isArray(raw.subAccount) && raw.subAccount.length > 0) {
        visit(raw.subAccount, {
          type: account.type,
          categoryID: account.categoryID,
          category: account.category,
          isBankAndCash: account.isBankAndCash,
          isContra: account.isContra,
        });
      }
    });
  };

  visit(accounts);
  return Array.from(options.values());
};
