import { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Modal,
  Pagination,
  SegmentedControl,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { IconBell } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import classes from './NeedActionsDialog.module.css';

const PAGE_SIZE = 5;
export type NeedActionCategory = 'longRunning' | 'overdue' | 'new';
type NeedActionFilter = 'all' | NeedActionCategory;

export interface NeedActionItem {
  id: string;
  title: string;
  number: string;
  detail?: string;
  date?: string | null;
  dateKind?: 'due' | 'accepted' | 'target' | 'transaction';
  category?: NeedActionCategory;
  severity?: 'stale' | 'warn' | 'ok';
  path: string;
  action: string;
}

const getCategory = (item: NeedActionItem): NeedActionCategory => item.category ?? 'new';

const getSeverity = (item: NeedActionItem): NonNullable<NeedActionItem['severity']> => {
  const category = getCategory(item);
  if (category === 'overdue') return item.severity ?? 'stale';
  if (category === 'longRunning') return 'warn';
  return 'ok';
};

const formatDate = (value: string, language: string): string => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return value;

  return new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
};

interface Props {
  count: number;
  queryKey: readonly unknown[];
  load: () => Promise<NeedActionItem[]>;
  refreshCount?: () => Promise<unknown>;
  showFilters?: boolean;
  onAction?: (item: NeedActionItem) => void;
}

/** The sidebar supplies the count; document APIs supply the role-scoped rows on demand. */
export function NeedActionsDialog({
  count,
  queryKey,
  load,
  refreshCount,
  showFilters = false,
  onAction,
}: Readonly<Props>) {
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation('needActions');
  const subject = useAuthQueryScope();
  const [opened, setOpened] = useState(false);
  const [filter, setFilter] = useState<NeedActionFilter>('all');
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['need-actions', subject, currentLanguage, count, ...queryKey],
    queryFn: load,
    enabled: opened && count > 0,
    staleTime: 15_000,
  });
  const items = [...(query.data ?? [])].sort((a, b) => {
    const left = a.date ? new Date(a.date).getTime() : Infinity;
    const right = b.date ? new Date(b.date).getTime() : Infinity;
    return left - right;
  });
  const counts: Record<NeedActionFilter, number> = {
    all: items.length,
    longRunning: items.filter((item) => getCategory(item) === 'longRunning').length,
    overdue: items.filter((item) => getCategory(item) === 'overdue').length,
    new: items.filter((item) => getCategory(item) === 'new').length,
  };
  const filteredItems =
    filter === 'all' ? items : items.filter((item) => getCategory(item) === filter);
  const pages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const segmentOptions = (['all', 'longRunning', 'overdue', 'new'] as const).map((value) => ({
    value,
    label: t(`filters.${value}`, { count: counts[value] }),
  }));
  const showingFrom = filteredItems.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, filteredItems.length);
  const actionColor = count > 0 ? 'red' : 'primary';
  const refetchActionsAndCount = async () => {
    await Promise.all([query.refetch(), refreshCount?.()]);
  };

  return (
    <>
      <Button
        variant="light"
        color={actionColor}
        leftSection={<IconBell size={18} />}
        onClick={() => {
          setFilter('all');
          setPage(1);
          setOpened(true);
        }}
      >
        {t('button')}
        {count > 0 && (
          <Badge ml="xs" color={actionColor} variant="filled">
            {count}
          </Badge>
        )}
      </Button>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        size="lg"
        centered
        title={
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon variant="light" color="primary" radius="md" size="lg">
              <IconBell size={18} />
            </ThemeIcon>
            <Stack gap={0}>
              <Text size="sm" fw={700}>
                {t('title')}
              </Text>
              <Text size="xs" c="dimmed">
                {t('summary', { count })}
              </Text>
            </Stack>
          </Group>
        }
        classNames={{ header: classes.modalHeader }}
        styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
        closeButtonProps={{ 'aria-label': t('close') }}
      >
        {showFilters && query.isSuccess && items.length > 0 && (
          <SegmentedControl
            fullWidth
            size="sm"
            data={segmentOptions}
            value={filter}
            aria-label={t('filterLabel')}
            onChange={(value) => {
              setFilter(value as NeedActionFilter);
              setPage(1);
            }}
            mb="md"
          />
        )}
        <Stack gap="sm">
          {query.isLoading && <Text c="dimmed">{t('loading')}</Text>}
          {query.isError && (
            <Button variant="subtle" onClick={refetchActionsAndCount}>
              {t('retry')}
            </Button>
          )}
          {query.isSuccess && items.length !== count && (
            <Group justify="space-between" gap="xs">
              <Text size="xs" c="orange.8">
                {t('mismatch')}
              </Text>
              <Button size="compact-xs" variant="subtle" onClick={refetchActionsAndCount}>
                {t('retry')}
              </Button>
            </Group>
          )}
          {query.isSuccess && filteredItems.length === 0 && (
            <Text c="dimmed">{items.length === 0 ? t('empty') : t('emptyFilter')}</Text>
          )}
          {visible.length > 0 && (
            <div className={classes.list}>
              <Stack gap="xs">
                {visible.map((item) => {
                  const severity = getSeverity(item);
                  return (
                    <Group
                      key={item.id}
                      className={classes.row}
                      data-severity={severity}
                      justify="space-between"
                      wrap="nowrap"
                    >
                      <Stack gap={2} className={classes.main}>
                        <Text size="sm" fw={600}>
                          {item.title}
                        </Text>
                        <Text size="xs" c="primary.7" fw={600}>
                          {item.number}
                        </Text>
                        {item.detail && (
                          <Text size="xs" c="dimmed">
                            {item.detail}
                          </Text>
                        )}
                        {item.date && (
                          <Text
                            size="xs"
                            c={
                              severity === 'stale'
                                ? 'red.7'
                                : severity === 'warn'
                                  ? 'orange.8'
                                  : 'dimmed'
                            }
                          >
                            {t(`date.${item.dateKind ?? 'default'}`, {
                              date: formatDate(item.date, currentLanguage),
                            })}
                          </Text>
                        )}
                      </Stack>
                      <Button
                        className={classes.action}
                        size="compact-xs"
                        color={
                          severity === 'stale' ? 'red' : severity === 'warn' ? 'orange' : 'primary'
                        }
                        onClick={() => {
                          setOpened(false);
                          if (onAction) onAction(item);
                          else navigate(item.path);
                        }}
                      >
                        {item.action}
                      </Button>
                    </Group>
                  );
                })}
              </Stack>
            </div>
          )}
          {query.isSuccess && items.length > 0 && (
            <Group justify="space-between" className={classes.footer}>
              <Text size="xs" c="dimmed">
                {t('showing', {
                  from: showingFrom,
                  to: showingTo,
                  total: filteredItems.length,
                })}
              </Text>
              {pages > 1 && (
                <Pagination
                  total={pages}
                  value={currentPage}
                  onChange={setPage}
                  size="sm"
                  aria-label={t('paginationLabel')}
                />
              )}
            </Group>
          )}
        </Stack>
      </Modal>
    </>
  );
}
