import { useAuthStore } from '@/store/useAuthentications';

/** Keep data fetched for one signed-in user out of another user's query cache. */
export const readTokenSubject = (token: string | null): string => {
  const payload = token?.split('.')[1];
  if (!payload) return 'anonymous';
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const { sub } = JSON.parse(atob(padded)) as { sub?: unknown };
    return typeof sub === 'string' && sub !== '' ? sub : 'anonymous';
  } catch {
    return 'anonymous';
  }
};

export const useAuthQueryScope = () => useAuthStore((state) => readTokenSubject(state.accessToken));
