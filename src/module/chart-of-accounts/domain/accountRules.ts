import { getCategoryPrefix } from '@/lib/accounting/accountTypes';
import { isDebitNormal } from '@/lib/accounting/normalBalance';
import type { CategoryAccountModel } from './categoryAccount';

export { getCategoryPrefix };

export type AccountType = 'SingleAccount' | 'SubAccount' | 'HeaderAccount';
export type AccessScope = 'AllUsers' | 'SpecialUsers' | 'CertainRoles';

/** I6: a new account name needs at least this many characters (edit only requires one). */
export const MIN_CREATE_NAME_LENGTH = 3;
export const MAX_ACCOUNT_NAME_LENGTH = 255;

/** Validators return an i18n key of the `chartOfAccounts` namespace, or null when the value is valid. */
export type ValidationKey =
  | 'validation.nameMin'
  | 'validation.nameRequired'
  | 'validation.nameMax'
  | 'validation.codeRequired'
  | 'validation.codePrefix'
  | 'validation.categoryRequired';

export const validateCreateName = (value: string): ValidationKey | null => {
  const { length } = value.trim();
  if (length < MIN_CREATE_NAME_LENGTH) return 'validation.nameMin';
  return length > MAX_ACCOUNT_NAME_LENGTH ? 'validation.nameMax' : null;
};

export const validateEditName = (value: string): ValidationKey | null => {
  const { length } = value.trim();
  if (length === 0) return 'validation.nameRequired';
  return length > MAX_ACCOUNT_NAME_LENGTH ? 'validation.nameMax' : null;
};

export const validateAccountCode = (value: string): ValidationKey | null =>
  value.trim().length === 0 ? 'validation.codeRequired' : null;

/** The first digit of an account code is the class of its category (1 assets to 8 other expenses). */
export const codeMatchesCategory = (
  code: string,
  category?: Pick<CategoryAccountModel, 'categoryID' | 'name'>
): boolean => !category || !code.trim() || code.trim().startsWith(getCategoryPrefix(category));

export const validateAccountCodePrefix = (
  code: string,
  category?: Pick<CategoryAccountModel, 'categoryID' | 'name'>
): ValidationKey | null => (codeMatchesCategory(code, category) ? null : 'validation.codePrefix');

export const validateAccountCategory = (value: string): ValidationKey | null =>
  !value ? 'validation.categoryRequired' : null;

export const hasValidName = (name: string, minLength: number): boolean =>
  name.trim().length >= minLength && name.trim().length <= MAX_ACCOUNT_NAME_LENGTH;

export const hasAccountCode = (code: string): boolean => code.trim().length > 0;

/** I6: cash/bank flag follows the category: code `KB`, or a name containing "kas" or "bank". */
export const isCashBankCategory = (cat?: Pick<CategoryAccountModel, 'categoryID' | 'name'>) => {
  if (!cat) return false;
  const name = (cat.name || '').toLowerCase();
  return cat.categoryID === 'KB' || name.includes('kas') || name.includes('bank');
};

/** I5: effective normal side of an account: the category flag (debit when unset), flipped by contra. */
export const resolveEffectiveDebit = (categoryIsDebit: boolean | undefined, isContra: boolean) =>
  isDebitNormal({ isDebit: categoryIsDebit ?? true, isContra });

export interface HierarchyAccessInput {
  accountType: string;
  headAccountId: string | null;
  accessScope: string;
  specialUsersCount: number;
  certainRolesCount: number;
}

/** A Header account is always visible to all users; Single and Sub accounts choose their access. */
export const accountHasAccessChoice = (accountType: string): boolean =>
  accountType !== 'HeaderAccount';

/** I6: a Sub account needs its head account; an account with a restricted scope needs members. */
export const isHierarchyAndAccessValid = ({
  accountType,
  headAccountId,
  accessScope,
  specialUsersCount,
  certainRolesCount,
}: HierarchyAccessInput): boolean => {
  if (accountType === 'SubAccount' && !headAccountId) return false;
  if (accountHasAccessChoice(accountType)) {
    if (accessScope === 'SpecialUsers' && specialUsersCount === 0) return false;
    if (accessScope === 'CertainRoles' && certainRolesCount === 0) return false;
  }
  return true;
};

/** I7: locked accounts cannot be selected for bulk actions. */
const isFlagEnabled = (value: boolean | string | undefined): boolean =>
  value === true || value === 'true';

/** Archive and delete checks must see any non-zero raw balance, including sub-cent values. */
export const hasNonZeroAccountBalance = (amount?: number): boolean =>
  Math.abs(Number(amount) || 0) > 0;

export const isAccountSelectable = (account: {
  isLocked?: boolean | string;
  isHead?: boolean;
  isInUse?: boolean;
  subAccount?: unknown[];
  amount?: number;
}): boolean =>
  !isFlagEnabled(account.isLocked) &&
  !account.isHead &&
  !account.subAccount?.length &&
  !account.isInUse &&
  !hasNonZeroAccountBalance(account.amount);

/**
 * I7: why an account cannot be deleted, or null when it can. A locked account, an account with
 * sub accounts and an account carrying a balance are kept (archive them instead): the backend
 * deletes them without a word, together with their sub accounts.
 */
export type AccountBlockReason = 'locked' | 'hasSubAccounts' | 'hasBalance' | 'inUse';

export const deleteBlockReason = (account: {
  isLocked?: boolean | string;
  isHead?: boolean;
  isInUse?: boolean;
  subAccount?: unknown[];
  amount?: number;
}): AccountBlockReason | null => {
  if (isFlagEnabled(account.isLocked)) return 'locked';
  if (account.isHead || (account.subAccount?.length ?? 0) > 0) return 'hasSubAccounts';
  if (account.isInUse) return 'inUse';
  if (hasNonZeroAccountBalance(account.amount)) return 'hasBalance';
  return null;
};

export const canDeleteAccount = (account: Parameters<typeof deleteBlockReason>[0]): boolean =>
  deleteBlockReason(account) === null;

/** I7: locked accounts cannot be archived. */
export const canArchiveAccount = (account: {
  isLocked?: boolean | string;
  isHead?: boolean;
  isInUse?: boolean;
  subAccount?: unknown[];
  amount?: number;
  isArchived?: boolean;
}): boolean =>
  !isFlagEnabled(account.isLocked) &&
  (account.isArchived === true ||
    (!account.isHead &&
      !account.subAccount?.length &&
      !account.isInUse &&
      !hasNonZeroAccountBalance(account.amount)));

/** I7: a locked account cannot be edited at all. */
export const canEditAccount = (account: { isLocked?: boolean | string }): boolean =>
  !isFlagEnabled(account.isLocked);
