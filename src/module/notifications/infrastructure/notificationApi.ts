import apiClient from '@/lib/http/apiClient';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPage {
  results: AppNotification[];
  nextCursor: string | null;
  unreadCount: number;
}

type Envelope<T> = { data: T };
const BASE = '/v1/notifications';
const NO_STORE_REQUEST = {
  adapter: 'fetch',
  fetchOptions: { cache: 'no-store' },
} as const;

export const fetchNotifications = async (cursor?: string): Promise<NotificationPage> => {
  const response = await apiClient.get<Envelope<NotificationPage>>(BASE, {
    params: { limit: cursor ? 10 : 5, ...(cursor ? { cursor } : {}) },
    ...NO_STORE_REQUEST,
  });
  return response.data.data;
};

export const fetchUnreadCount = async (): Promise<number> => {
  const response = await apiClient.get<Envelope<{ count: number }>>(`${BASE}/unread-count`, {
    ...NO_STORE_REQUEST,
  });
  return response.data.data.count;
};

export const markNotificationRead = async (id: string): Promise<void> => {
  await apiClient.patch(`${BASE}/${id}/read`);
};

export const markAllNotificationsRead = async (): Promise<void> => {
  await apiClient.patch(`${BASE}/read-all`);
};
