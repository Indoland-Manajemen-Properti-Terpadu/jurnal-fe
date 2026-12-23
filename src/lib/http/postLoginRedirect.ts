import { routes } from '@/router/routes';

const POST_LOGIN_PATH_KEY = 'jurnal.post-login-path';
const AUTH_PATHS = [
  routes.login,
  routes.forgotPassword,
  routes.oauthCallback,
  routes.oauthRedirect,
];

const isAuthenticationPath = (pathname: string) =>
  AUTH_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/** Keep the protected page that triggered an expired-session redirect, scoped to this tab. */
export const rememberPostLoginPath = () => {
  if (typeof window === 'undefined') return;

  const { pathname, search, hash } = window.location;
  if (!pathname || pathname === routes.landing || isAuthenticationPath(pathname)) return;

  try {
    window.sessionStorage.setItem(POST_LOGIN_PATH_KEY, `${pathname}${search}${hash}`);
  } catch {
    // Session storage can be unavailable; login will fall back to the dashboard.
  }
};

/** Consume only an internal app path; invalid or auth-loop destinations fall back to the dashboard. */
export const consumePostLoginPath = (): string | null => {
  if (typeof window === 'undefined') return null;

  let candidate: string | null;
  try {
    candidate = window.sessionStorage.getItem(POST_LOGIN_PATH_KEY);
    window.sessionStorage.removeItem(POST_LOGIN_PATH_KEY);
  } catch {
    return null;
  }

  if (!candidate?.startsWith('/') || candidate.startsWith('//')) return null;

  try {
    const destination = new URL(candidate, window.location.origin);
    if (
      destination.origin !== window.location.origin ||
      isAuthenticationPath(destination.pathname)
    ) {
      return null;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return null;
  }
};
