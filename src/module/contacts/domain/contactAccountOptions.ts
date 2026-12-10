import type { AccountOption, ContactGroup, FilteredAccount, PaymentTerm } from './contact';
import type { SelectOption } from './contactRegion';

export type OptionGroup = { group: string; items: SelectOption[] };

export type ContactAccountRecord = {
  id?: string;
  accountNumber?: string;
  name?: string;
  type?: string;
  category?: { name?: string; categoryID?: string };
  categoryID?: string;
  isPostable?: boolean;
  isHead?: boolean;
  isArchived?: boolean;
  deleted?: boolean;
  subAccount?: ContactAccountRecord[];
};

/** Flattens active, postable leaf accounts while carrying the parent category onto children. */
export const flattenContactAccountOptions = (
  accounts: ContactAccountRecord[],
  fallbackCategory: string
): AccountOption[] => {
  const result: AccountOption[] = [];
  const seen = new Set<string>();

  const visit = (
    entries: ContactAccountRecord[],
    inherited?: Pick<ContactAccountRecord, 'type' | 'category' | 'categoryID'>
  ) => {
    entries.forEach((raw) => {
      const account = {
        ...raw,
        type: raw.type ?? inherited?.type,
        category: raw.category ?? inherited?.category,
        categoryID: raw.categoryID ?? inherited?.categoryID,
      };
      const hasChildren = (raw.subAccount?.length ?? 0) > 0;
      if (
        account.id &&
        !seen.has(account.id) &&
        !account.deleted &&
        !account.isArchived &&
        account.isPostable !== false &&
        !account.isHead &&
        !hasChildren
      ) {
        seen.add(account.id);
        result.push({
          id: account.id,
          label: `${account.accountNumber ? `${account.accountNumber} · ` : ''}${account.name ?? ''}`,
          category: account.category?.name ?? account.type ?? fallbackCategory,
          categoryID: account.categoryID ?? account.category?.categoryID,
          accountNumber: account.accountNumber,
          name: account.name,
        });
      }
      if (hasChildren) {
        visit(raw.subAccount ?? [], {
          type: account.type,
          category: account.category,
          categoryID: account.categoryID,
        });
      }
    });
  };

  visit(accounts);
  return result;
};

/** General chart of accounts grouped by category, first occurrence of an id wins. */
export const groupAccountOptions = (
  accounts: AccountOption[],
  fallbackCategory: string
): OptionGroup[] => {
  const groups = new Map<string, SelectOption[]>();
  const seenIds = new Set<string>();

  accounts.forEach((account) => {
    if (account.id && !seenIds.has(account.id)) {
      seenIds.add(account.id);
      const category = account.category || fallbackCategory;
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category)!.push({
        value: account.id,
        label: account.label,
        categoryID: account.categoryID,
      });
    }
  });

  return Array.from(groups.entries()).map(([group, items]) => ({ group, items }));
};

/**
 * Recommended AR/AP accounts first, then the general chart without repeating an id that
 * was already listed.
 */
export const buildAccountSelectData = (
  recommended: FilteredAccount[],
  general: OptionGroup[],
  recommendedLabel: string,
  allowedCategory: string,
  currentId?: string | null
): OptionGroup[] => {
  const seenIds = new Set<string>();
  const result: OptionGroup[] = [];

  const recommendedItems: SelectOption[] = [];
  recommended.forEach((account) => {
    if (account.id && !seenIds.has(account.id)) {
      seenIds.add(account.id);
      recommendedItems.push({
        value: account.id,
        label: `${account.accountNumber} - ${account.name}`,
      });
    }
  });
  if (recommendedItems.length > 0) {
    result.push({ group: recommendedLabel, items: recommendedItems });
  }

  general.forEach((group) => {
    const items = group.items.filter((item) => {
      if (!item.value || seenIds.has(item.value) || item.categoryID !== allowedCategory) {
        return false;
      }
      seenIds.add(item.value);
      return true;
    });
    if (items.length > 0) result.push({ group: group.group, items });
  });

  if (currentId && !seenIds.has(currentId)) {
    const legacy = general.flatMap((group) => group.items).find((item) => item.value === currentId);
    result.push({
      group: recommendedLabel,
      items: [{ ...(legacy ?? { value: currentId, label: currentId }), disabled: true }],
    });
  }

  return result;
};

export const buildGroupOptions = (groups: ContactGroup[]): SelectOption[] => {
  const seen = new Set<string>();
  const options: SelectOption[] = [];
  groups.forEach((group) => {
    if (group.id && group.name && !seen.has(group.id)) {
      seen.add(group.id);
      options.push({ value: group.id, label: group.name });
    }
  });
  return options;
};

export const resolveContactGroupIds = (values: string[], groups: ContactGroup[]): string[] => {
  const byId = new Set(groups.map((group) => group.id));
  const byName = new Map(groups.map((group) => [group.name, group.id]));
  return values.map((value) => (byId.has(value) ? value : (byName.get(value) ?? '')));
};

/** One option per distinct number of days; `immediateLabel` replaces "0 days". */
export const buildPaymentTermOptions = (
  terms: PaymentTerm[],
  labels: { immediate: string; days: (count: number) => string }
): SelectOption[] => {
  const seenDays = new Set<number>();
  const options: SelectOption[] = [];
  terms.forEach((term) => {
    if (!seenDays.has(term.days)) {
      seenDays.add(term.days);
      options.push({
        value: String(term.days),
        label: `${term.name} (${term.days === 0 ? labels.immediate : labels.days(term.days)})`,
      });
    }
  });
  return options;
};
