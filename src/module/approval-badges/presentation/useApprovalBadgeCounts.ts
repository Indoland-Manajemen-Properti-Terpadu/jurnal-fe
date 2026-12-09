import { useQuery } from '@tanstack/react-query';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import { emptySidebarBadgeCounts } from '../domain/sidebarBadgeCounts';
import { fetchSidebarBadgeCounts } from '../infrastructure/sidebarBadgeApi';

const REFRESH_MS = 30_000;

/** One authenticated API request supplies all counts used by the sidebar. */
export function useApprovalBadgeCounts() {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: ['sidebar-badges', subject],
    queryFn: fetchSidebarBadgeCounts,
    placeholderData: emptySidebarBadgeCounts,
    retry: false,
    refetchInterval: REFRESH_MS,
    staleTime: 15_000,
  });
}
