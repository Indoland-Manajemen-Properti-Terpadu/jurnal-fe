const STORAGE_KEY = 'jurnal-oauth-state';
const MAX_AGE_MS = 10 * 60 * 1000;

interface PendingOAuthState {
  value: string;
  createdAt: number;
}

export const createOAuthState = (): string => {
  const value = crypto.randomUUID();
  const pending: PendingOAuthState = { value, createdAt: Date.now() };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  return value;
};

/** A state is single-use even when the callback is invalid. */
export const consumeOAuthState = (received: string | null): boolean => {
  const saved = sessionStorage.getItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
  if (!saved || !received) return false;
  try {
    const pending = JSON.parse(saved) as PendingOAuthState;
    const age = Date.now() - pending.createdAt;
    return pending.value === received && age >= 0 && age <= MAX_AGE_MS;
  } catch {
    return false;
  }
};

export const oauthAuthorizeUrl = (
  config: { providerUrl: string; clientId: string; redirectUri: string },
  siteId: string,
  state: string,
  currentOrigin: string
): string => {
  const redirect = new URL(config.redirectUri);
  if (redirect.origin !== currentOrigin || redirect.pathname !== '/callback') {
    throw new Error('OAuth callback origin does not match this application');
  }
  const url = new URL(`${config.providerUrl.replace(/\/$/, '')}/oauth/authorize`);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('id_site', siteId);
  url.searchParams.set('state', state);
  url.searchParams.set('scope', '');
  return url.toString();
};
