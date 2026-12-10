import type { QueryClient } from '@tanstack/react-query';
import { readTokenSubject } from '@/lib/http/useAuthQueryScope';
import { useAuthStore } from '@/store/useAuthentications';

/** Drop cached server data when one account is replaced by another in the same app session. */
export const bindQueryClientToAuthSubject = (queryClient: QueryClient) => {
  let subject = readTokenSubject(useAuthStore.getState().accessToken);

  return useAuthStore.subscribe((state) => {
    const nextSubject = readTokenSubject(state.accessToken);
    if (nextSubject === subject) return;

    subject = nextSubject;
    queryClient.cancelQueries().catch(() => undefined);
    queryClient.clear();
  });
};
