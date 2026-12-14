export interface DetailAccountModel {
  id?: string;
  isLocked?: boolean;
  isArchived?: boolean;
  isHead?: boolean;
  isInUse?: boolean;
  isPostable?: boolean;
  referenceDescription?: string | null;
  name?: string;
  type?: string;
  isContra?: boolean;
  accountNumber?: string;
  description?: string;
  category?: Category;
  subAccount?: unknown[];
  /** The parent of a Sub account; `null` for a top level account. */
  headerAccount?: { id?: string; name?: string; accountNumber?: string } | null;
  amount?: number;
  draftAmount?: number;
  isPublished?: boolean;
  isAllUser?: boolean;
  level?: string;
  reconciliationDetail?: unknown[];
  journals?: unknown[];
  site?: Site;
  deleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  importInfo?: { performedBy: string; performedByName?: string; importedAt: string } | null;
}

export interface Category {
  id?: string;
  categoryID?: string;
  name?: string;
  /** Backend normal side flag; absent for older payloads. */
  isDebit?: boolean;
  deleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Site {
  id?: string;
  name?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export const accountDetailData = (data?: Partial<DetailAccountModel>): DetailAccountModel => ({
  id: data?.id || '',
  isLocked: data?.isLocked || false,
  isArchived: data?.isArchived || false,
  isHead: data?.isHead,
  isInUse: data?.isInUse,
  isPostable: data?.isPostable,
  referenceDescription: data?.referenceDescription ?? null,
  name: data?.name || 'N/A',
  type: data?.type || 'N/A',
  isContra: data?.isContra,
  accountNumber: data?.accountNumber || 'N/A',
  description: data?.description || '',
  category: data?.category || { id: '', name: 'N/A' },
  subAccount: data?.subAccount || [],
  headerAccount: data?.headerAccount ?? null,
  amount: data?.amount || 0,
  draftAmount: data?.draftAmount || 0,
  isPublished: data?.isPublished || false,
  isAllUser: data?.isAllUser || false,
  level: data?.level || '0',
  reconciliationDetail: data?.reconciliationDetail || [],
  journals: data?.journals || [],
  site: data?.site || { id: '', name: 'N/A' },
  deleted: data?.deleted || false,
  createdAt: data?.createdAt || new Date(),
  updatedAt: data?.updatedAt || new Date(),
  importInfo: data?.importInfo ?? null,
});
