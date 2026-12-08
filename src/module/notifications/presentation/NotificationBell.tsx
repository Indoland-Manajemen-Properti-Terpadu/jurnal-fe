import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Indicator,
  Menu,
  Skeleton,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import {
  Bell,
  CaretDown,
  CheckCircle,
  SpeakerHigh,
  SpeakerSlash,
  WarningCircle,
} from '@phosphor-icons/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { BASE_URL } from '@/lib/http/endpoints';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import { useAuthStore } from '@/store/useAuthentications';
import { notificationLink } from '../domain/notificationLink';
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from '../infrastructure/notificationApi';
import {
  isSoundMuted,
  playNotificationSound,
  setSoundMuted,
  unlockSound,
} from './notificationSound';
import styles from './NotificationBell.module.css';

const notificationKey = (subject: string) => ['notifications', subject] as const;

const relativeTime = (value: string, language: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  const unit: Intl.RelativeTimeFormatUnit =
    minutes < 60 ? 'minute' : minutes < 1440 ? 'hour' : 'day';
  const amount =
    unit === 'minute'
      ? minutes
      : unit === 'hour'
        ? Math.floor(minutes / 60)
        : Math.floor(minutes / 1440);
  return new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(-amount, unit);
};

export function NotificationBell() {
  const { t, currentLanguage } = useTranslation('navigation');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const subject = useAuthQueryScope();
  const token = useAuthStore((state) => state.accessToken);
  const [opened, setOpened] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(isSoundMuted);
  const countKey = [...notificationKey(subject), 'unread'];
  const countQuery = useQuery({
    queryKey: countKey,
    queryFn: fetchUnreadCount,
    enabled: Boolean(token),
    retry: false,
  });
  const count = countQuery.data ?? 0;

  const load = async (next?: string) => {
    setLoading(true);
    setFailed(false);
    try {
      const page = await fetchNotifications(next);
      setItems((previous) =>
        next
          ? [
              ...previous,
              ...page.results.filter((entry) => !previous.some((item) => item.id === entry.id)),
            ]
          : page.results
      );
      setCursor(page.nextCursor);
      queryClient.setQueryData(countKey, page.unreadCount);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return undefined;
    const socket = io(BASE_URL, {
      auth: (callback) => callback({ token: useAuthStore.getState().accessToken }),
    });
    socket.on(
      'notification:new',
      (payload: { notification: AppNotification; unreadCount: number }) => {
        queryClient.setQueryData([...notificationKey(subject), 'unread'], payload.unreadCount);
        queryClient.invalidateQueries({ queryKey: ['approval-badges', subject] });
        setItems((previous) =>
          previous.some((item) => item.id === payload.notification.id)
            ? previous
            : [payload.notification, ...previous]
        );
        playNotificationSound();
      }
    );
    socket.on('notification:unread-count', (payload: { count: number }) => {
      queryClient.setQueryData([...notificationKey(subject), 'unread'], payload.count);
    });
    socket.on('connect', () => {
      queryClient.invalidateQueries({ queryKey: notificationKey(subject) });
      queryClient.invalidateQueries({ queryKey: ['approval-badges', subject] });
    });
    socket.io.on('reconnect', () => {
      queryClient.invalidateQueries({ queryKey: notificationKey(subject) });
      load();
    });
    const onInteraction = () => unlockSound();
    window.addEventListener('pointerdown', onInteraction, { once: true });
    window.addEventListener('keydown', onInteraction, { once: true });
    return () => {
      socket.disconnect();
      window.removeEventListener('pointerdown', onInteraction);
      window.removeEventListener('keydown', onInteraction);
    };
  }, [token, subject, queryClient]);

  const openLink = async (notification: AppNotification) => {
    if (!notification.isRead) {
      try {
        await markNotificationRead(notification.id);
        setItems((previous) =>
          previous.map((item) => (item.id === notification.id ? { ...item, isRead: true } : item))
        );
        queryClient.invalidateQueries({ queryKey: countKey });
      } catch {
        setFailed(true);
      }
    }
    setOpened(false);
    const destination = notificationLink(notification.link);
    if (destination) navigate(destination);
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((previous) => previous.map((item) => ({ ...item, isRead: true })));
      queryClient.setQueryData(countKey, 0);
    } catch {
      setFailed(true);
    }
  };

  return (
    <Menu
      shadow="md"
      width={400}
      radius="lg"
      position="bottom-end"
      opened={opened}
      onChange={(value) => {
        setOpened(value);
        if (value) load();
      }}
    >
      <Menu.Target>
        <Indicator
          inline
          disabled={count === 0}
          label={count > 99 ? '99+' : count}
          size={16}
          color="red"
          offset={4}
          withBorder
        >
          <ActionIcon
            size={36}
            radius="md"
            variant="default"
            aria-label={t('notificationUnread', { count })}
          >
            <Bell size={20} weight="duotone" />
          </ActionIcon>
        </Indicator>
      </Menu.Target>
      <Menu.Dropdown className={styles.dropdown}>
        <Group className={styles.header} justify="space-between" align="center" wrap="nowrap">
          <Group gap="xs" wrap="nowrap">
            <Text fw={700} size="md">
              {t('notifications')}
            </Text>
            {count > 0 && (
              <Badge size="sm" radius="sm" color="primary" variant="light">
                {t('notificationUnreadCount', { count: count > 99 ? '99+' : count })}
              </Badge>
            )}
          </Group>
          <Group className={styles.actions} gap={4} wrap="nowrap">
            <Tooltip label={muted ? t('soundOff') : t('soundOn')} withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                aria-label={muted ? t('soundOff') : t('soundOn')}
                aria-pressed={muted}
                onClick={() => {
                  setSoundMuted(!muted);
                  setMuted(!muted);
                }}
              >
                {muted ? <SpeakerSlash size={18} /> : <SpeakerHigh size={18} />}
              </ActionIcon>
            </Tooltip>
            {count > 0 && (
              <Button
                variant="subtle"
                size="compact-xs"
                leftSection={<CheckCircle size={15} />}
                onClick={() => markAll()}
              >
                {t('markAllRead')}
              </Button>
            )}
          </Group>
        </Group>
        <Box className={styles.list}>
          {failed && (
            <Box className={styles.error} role="alert">
              <Group gap="xs" wrap="nowrap" align="center">
                <WarningCircle size={18} aria-hidden="true" />
                <Text size="xs">{t('notificationError')}</Text>
              </Group>
              <Button variant="subtle" size="compact-xs" onClick={() => load()}>
                {t('retryNotification')}
              </Button>
            </Box>
          )}
          {loading && items.length === 0 && (
            <Stack gap="xs" p="xs" aria-label={t('notificationLoading')}>
              <Skeleton height={56} radius="md" />
              <Skeleton height={56} radius="md" />
              <Skeleton height={56} radius="md" />
              <Text size="xs" c="dimmed" ta="center" role="status">
                {t('notificationLoading')}
              </Text>
            </Stack>
          )}
          {!loading && !failed && items.length === 0 && (
            <Stack className={styles.empty} gap="xs" align="center">
              <Box className={styles.emptyIcon}>
                <Bell size={20} />
              </Box>
              <Text fw={600} size="sm">
                {t('notificationEmpty')}
              </Text>
            </Stack>
          )}
          {items.length > 0 && (
            <Stack gap={4}>
              {items.map((item) => (
                <UnstyledButton
                  key={item.id}
                  className={`${styles.item} ${item.isRead ? '' : styles.itemUnread}`}
                  onClick={() => openLink(item)}
                  aria-label={`${item.title}. ${item.message}. ${relativeTime(item.createdAt, currentLanguage)}${item.isRead ? '' : `. ${t('notificationItemUnread')}`}`}
                >
                  <Box className={styles.itemIcon} aria-hidden="true">
                    <Bell size={18} weight={item.isRead ? 'regular' : 'fill'} />
                  </Box>
                  <Box className={styles.itemContent}>
                    <Group
                      className={styles.itemTitleRow}
                      justify="space-between"
                      gap="xs"
                      wrap="nowrap"
                    >
                      <Text fw={item.isRead ? 600 : 700} size="sm" lineClamp={1}>
                        {item.title}
                      </Text>
                      {!item.isRead && <span className={styles.unreadDot} aria-hidden="true" />}
                    </Group>
                    <Text size="xs" c="dimmed" lineClamp={2}>
                      {item.message}
                    </Text>
                    <Text className={styles.timestamp} size="xs" c="dimmed">
                      {relativeTime(item.createdAt, currentLanguage)}
                    </Text>
                  </Box>
                </UnstyledButton>
              ))}
            </Stack>
          )}
        </Box>
        {cursor && (
          <Box className={styles.footer}>
            <Button
              fullWidth
              variant="subtle"
              loading={loading}
              leftSection={<CaretDown size={16} />}
              onClick={() => load(cursor)}
            >
              {t('loadMoreNotifications')}
            </Button>
          </Box>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
