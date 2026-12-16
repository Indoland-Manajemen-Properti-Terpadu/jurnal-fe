import type { RawJournalTags } from './journalTags';
/** A journal entry as the backend returns it, and the payload that creates one. */

export interface JournalSite {
  id?: string;
  name?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface JournalCategory {
  id?: string;
  categoryID?: string;
  name?: string;
  deleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface JournalAttachment {
  id?: string;
  filePath?: string;
  fileName?: string;
  mimeType?: string;
  site?: JournalSite;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface JournalLineAccount {
  id?: string;
  isLocked?: boolean;
  name?: string;
  type?: string;
  accountNumber?: string;
  isBankAndCash?: boolean;
  category?: JournalCategory;
  subAccount?: unknown[];
  amount?: number;
  draftAmount?: number;
  isPublished?: boolean;
  isAllUser?: boolean;
  level?: string;
  reconciliationDetail?: unknown[];
  journals?: unknown[];
  site?: JournalSite;
  deleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/** One debit or credit line of a journal entry (detail view). */
export interface JournalEntryLine {
  id?: string;
  account?: JournalLineAccount;
  transactionType?: string;
  transactionDate?: Date | string;
  description?: string;
  equityMovement?: 'capital_contribution' | 'owner_distribution';
  isRestricted?: boolean;
  debit?: number;
  credit?: number;
  site?: JournalSite;
  deleted?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  notes?: string;
}

/** The asset an asset journal books, as `GET /v1/journal/detail/:id` embeds it. */
export interface JournalAsset {
  id: string;
  code: string;
  name: string;
  categoryName?: string | null;
  notes?: string | null;
  brand?: string | null;
  modelType?: string | null;
  serialNumber?: string | null;
  condition?: string | null;
  location?: string | null;
  vendor?: { name?: string | null; phone?: string | null } | null;
  photos?: string[] | null;
}

/** `GET /v1/journal/detail/:id`. Several fields hold the string "-" when empty. */
export interface JournalEntryDetail {
  id?: string;
  transactionNumber?: string;
  /** The user's own proof number, when one was typed. */
  referenceNumber?: string | null;
  transactionDate?: Date | string;
  transactionType?: string;
  transactionDetail?: JournalEntryLine[];
  attachments?: JournalAttachment[];
  tags?: RawJournalTags;
  /** `ACTIVE`, `VOID` (cancelled) or `REVERSAL` (the entry that cancelled another). */
  status?: string;
  /** Whether the server lets this entry be voided; an edit is a void plus a new entry. */
  canVoid?: boolean;
  /** Why it cannot be voided (a petty cash entry, one that is already void, ...). */
  voidBlockedReason?: string | null;
  /** Id of the reversal entry, for a void entry. */
  reversedBy?: string | null;
  /** Id of the entry this one reverses, for a reversal entry. */
  reverses?: string | null;
  sourceType?: string | null;
  /** Present when the entry was posted for a fixed asset. */
  asset?: JournalAsset | null;
  site?: JournalSite;
  deleted?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  notes?: string;
  importInfo?: { performedBy: string; performedByName?: string; importedAt: string } | null;
}

interface AccountEntryAccount {
  id: string;
  isLocked: boolean;
  name: string;
  accountNumber: string;
  category: string;
  subAccount: unknown[];
  draftAmount: number;
  isPublished: boolean;
  isAllUser: boolean;
  level: string;
  reconciliationDetail: unknown[];
  journals: unknown[];
  site: JournalSite;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AccountEntryLine {
  id: string;
  account: AccountEntryAccount;
  description: string;
  debit: number;
  credit: number;
  site: JournalSite;
  createdAt: string;
  updatedAt: string;
}

/** One journal entry in the list of an account (`GET /v1/journal/account/:id`). */
export interface JournalEntryByAccount {
  id: string;
  transactionNumber: number;
  referenceNumber?: string | null;
  transactionDate: Date;
  transactionDetail: AccountEntryLine[];
  status: string;
  /** Whether the server allows a void, and why not (`voidBlockedReason`). */
  canVoid?: boolean;
  voidBlockedReason?: string | null;
  amount: number;
  credit: number;
  debit: number;
  balance: number;
  attachments: unknown[];
  notes: string;
  site: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntryLinePayload {
  equityMovement?: 'capital_contribution' | 'owner_distribution';
  isRestricted?: boolean;
  account: string;
  description: string;
  debit: number;
  credit: number;
}

export interface JournalEntryPayload {
  /** The user's own proof number (text, for example "INV-2026-001"); the system number is automatic. */
  referenceNumber?: string;
  transactionDate: string;
  transactionDetail: JournalEntryLinePayload[];
  notes: string;
  attachments: File[];
  tags: string[];
}

/** A row of the entry form before it is saved. Amounts are numbers rounded to the cent. */
export interface DraftLine {
  equityMovement?: 'capital_contribution' | 'owner_distribution';
  isRestricted?: boolean;
  account: string;
  description: string;
  debit: number;
  credit: number;
  key: string;
}

export interface Tag {
  id: string;
  site: string;
  name: string;
  color: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TagsResponse {
  code: number;
  message: string;
  data: {
    data: Tag[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  };
}
