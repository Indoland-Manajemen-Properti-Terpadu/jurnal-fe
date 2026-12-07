/** Path of a posting form that opens with one account preselected (`?fromAccountId=` or `?toAccountId=`). */
export const withAccountPrefill = (
  path: string,
  param: 'fromAccountId' | 'toAccountId',
  accountId: string,
  returnTo?: string
): string =>
  `${path}?${param}=${encodeURIComponent(accountId)}${
    returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : ''
  }`;

/** The page a form returns to (`?returnTo=`): a path inside the app, never another address. */
export const safeReturnTo = (raw: string | null): string | null => {
  if (!raw?.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null;
  return raw;
};

/** Attaches a created transfer journal to the caller's local return path when requested. */
export const withCreatedTransferJournal = (
  returnPath: string,
  journalId: string | null | undefined
) => {
  const url = new URL(returnPath, 'http://jurnal.local');
  if (url.searchParams.get('fundingTransferReturn') !== 'true') return returnPath;
  url.searchParams.delete('fundingTransferReturn');
  if (journalId) {
    url.searchParams.set('fundingTransferJournalId', journalId);
  } else {
    url.searchParams.set('fundingTransferLinkFailed', 'true');
  }
  return `${url.pathname}${url.search}${url.hash}`;
};

/** The bank-cash post response is normally enveloped, but keep the reader tolerant of direct data. */
export const createdJournalId = (response: unknown): string | null => {
  if (!response || typeof response !== 'object') return null;
  const root = response as Record<string, unknown>;
  const { data } = root;
  if (data && typeof data === 'object') {
    const { id, data: nested } = data as Record<string, unknown>;
    if (typeof id === 'string' && id) return id;
    if (nested && typeof nested === 'object') {
      const { id: nestedId } = nested as Record<string, unknown>;
      if (typeof nestedId === 'string' && nestedId) return nestedId;
    }
  }
  const { id } = root;
  return typeof id === 'string' && id ? id : null;
};

/** The account a form opens with, or a refusal when the form does not offer the one the URL names. */
export const resolvePrefill = (
  accountId: string,
  selectable: { id: string }[]
): { accountId: string | null; blocked: boolean } => {
  if (!accountId) return { accountId: null, blocked: false };
  const offered = selectable.some((account) => account.id === accountId);
  return offered ? { accountId, blocked: false } : { accountId: null, blocked: true };
};
