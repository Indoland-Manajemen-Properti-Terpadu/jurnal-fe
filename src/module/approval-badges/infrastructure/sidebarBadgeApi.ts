import apiClient from '@/lib/http/apiClient';
import type { SidebarBadgeCounts } from '../domain/sidebarBadgeCounts';

type Envelope<T> = { data: T };

export const fetchSidebarBadgeCounts = async (): Promise<SidebarBadgeCounts> => {
  const { data } = await apiClient.get<Envelope<SidebarBadgeCounts>>('/v1/sidebar-badges', {
    adapter: 'fetch',
    fetchOptions: { cache: 'no-store' },
  });
  return data.data;
};
