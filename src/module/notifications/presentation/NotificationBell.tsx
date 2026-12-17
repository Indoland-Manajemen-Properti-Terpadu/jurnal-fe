import { useEffect, useRef, useState } from 'react';
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Indicator,
  Menu,
  Skeleton,
  Stack,
  Switch,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import {
  Bell,
  CheckCircle,
  DotsThreeVertical,
  Tray,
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

const notificationDayGroup = (createdAt: string, today: Date, yesterday: Date) => {
  const timestamp = new Date(createdAt).getTime();
  if (timestamp >= today.getTime()) return 'today';
  if (timestamp >= yesterday.getTime()) return 'yesterday';
  return 'older';
};

export function NotificationBell() {
  const { t, currentLanguage } = useTranslation('navigation');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const subject = useAuthQueryScope();
  const token = useAuthStore((state) => state.accessToken);
  const listRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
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
  const visibleItems = onlyUnread ? items.filter((item) => !item.isRead) : items;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const groups = (['today', 'yesterday', 'older'] as const)
    .map((key) => ({
      key,
      items: visibleItems.filter(
        (item) => notificationDayGroup(item.createdAt, today, yesterday) === key
      ),
    }))
    .filter((group) => group.items.length > 0);

  const load = async (next?: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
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
      loadingRef.current = false;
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

  useEffect(() => {
    if (!opened || !cursor || loading || failed || !moreRef.current) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) load(cursor);
      },
      { root: listRef.current, rootMargin: '80px' }
    );
    observer.observe(moreRef.current);
    return () => observer.disconnect();
  }, [opened, cursor, loading, failed, load]);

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
      width={560}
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
          <Stack gap={2}>
            <Text fw={700} size="md">
              {t('notifications')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('notificationUnreadCount', { count })}
            </Text>
          </Stack>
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
            <Switch
              label={t('notificationOnlyUnread')}
              checked={onlyUnread}
              onChange={(event) => setOnlyUnread(event.currentTarget.checked)}
              size="sm"
            />
            <Menu position="bottom-end" withinPortal={false} shadow="md">
              <Menu.Target>
                <ActionIcon variant="subtle" color="gray" aria-label={t('notificationOptions')}>
                  <DotsThreeVertical size={20} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  leftSection={<CheckCircle size={16} />}
                  disabled={count === 0}
                  onClick={() => markAll()}
                >
                  {t('markAllRead')}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
        <Box className={styles.list} ref={listRef}>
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
          {!loading && !failed && visibleItems.length === 0 && !cursor && (
            <Stack className={styles.empty} gap="xs" align="center">
              <Box className={styles.emptyIllustration} aria-hidden="true">
                <span className={styles.emptyOrbit} />
                <span className={styles.emptySpark} />
                <Box className={styles.emptyCard}>
                  <span />
                  <span />
                  <span />
                </Box>
                <Box className={styles.emptyTray}>
                  <Tray size={104} weight="duotone" />
                </Box>
                <Box className={styles.emptyCheck}>
                  <CheckCircle size={40} weight="fill" />
                </Box>
              </Box>
              <Text fw={600} size="lg">
                {t(onlyUnread ? 'notificationUnreadEmpty' : 'notificationEmpty')}
              </Text>
              <Text size="sm" c="dimmed" maw={320}>
                {t(
                  onlyUnread ? 'notificationUnreadEmptyDescription' : 'notificationEmptyDescription'
                )}
              </Text>
              {onlyUnread && (
                <Button variant="subtle" size="sm" mt="sm" onClick={() => setOnlyUnread(false)}>
                  {t('notificationShowAll')}
                </Button>
              )}
            </Stack>
          )}
          {visibleItems.length > 0 && (
            <Stack gap="md">
              {groups.map((group) => (
                <Box component="section" key={group.key}>
                  <Text component="h3" size="xs" fw={600} c="dimmed" px="sm" mt={0} mb="xs">
                    {t(`notificationGroup.${group.key}`)}
                  </Text>
                  <Stack gap={4}>
                    {group.items.map((item) => (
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
                            {!item.isRead && (
                              <span className={styles.unreadDot} aria-hidden="true" />
                            )}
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
                </Box>
              ))}
            </Stack>
          )}
          {cursor && <div ref={moreRef} aria-hidden="true" style={{ height: 1 }} />}
          {loading && items.length > 0 && (
            <Text size="xs" c="dimmed" ta="center" py="sm" role="status">
              {t('notificationLoading')}
            </Text>
          )}
        </Box>
      </Menu.Dropdown>
    </Menu>
  );
}
