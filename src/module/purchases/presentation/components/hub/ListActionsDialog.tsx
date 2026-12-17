import dialogClasses from '@/components/NeedActionsDialog/NeedActionsDialog.module.css';
import { useState } from 'react';
import { Badge, Button, Group, Modal, Pagination, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconBell } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  actionPath,
  actionPrefix,
  lateDays,
  type ActionTargetType,
} from '@/module/purchases/domain/dashboard';
import type { ListTab } from '@/module/purchases/presentation/components/hub/hubTabs';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { useDashboardActions } from '@/module/purchases/presentation/hooks/useDashboard';
import classes from '@/module/purchases/presentation/components/hub/OverviewTab.module.css';

const PAGE_SIZE = 5;

type ActionTab = Exclude<ListTab, 'returns'>;

const TARGET_TYPES: Record<ActionTab, ActionTargetType> = {
  requests: 'purchaseRequest',
  orders: 'purchaseOrder',
  receipts: 'goodsReceipt',
  bills: 'purchaseBill',
  payments: 'paymentRequest',
};

export const ListActionsDialog = ({ tab }: Readonly<{ tab: ListTab }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const navigate = useNavigate();
  const hasActions = tab !== 'returns';
  const paymentTab = tab === 'payments';
  const query = useDashboardActions(
    hasActions,
    hasActions && !paymentTab ? TARGET_TYPES[tab] : undefined
  );
  const [opened, setOpened] = useState(false);
  const [page, setPage] = useState(1);
  if (!hasActions) return null;

  const actions = query.data?.items ?? [];
  const items = paymentTab
    ? actions.filter(
        ({ target }) => target.type === 'paymentRequest' || target.type === 'purchasePayment'
      )
    : actions;
  const total = paymentTab ? items.length : (query.data?.total ?? 0);
  const late = paymentTab
    ? items.filter(({ severity }) => severity === 'stale' || severity === 'warn').length
    : (query.data?.late ?? 0);
  const actionColor = late > 0 ? 'red' : 'primary';
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const activePage = Math.min(page, pages);
  const visible = items.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);

  return (
    <>
      <Button
        variant="light"
        color={actionColor}
        leftSection={<IconBell size={18} />}
        onClick={() => {
          setPage(1);
          setOpened(true);
        }}
      >
        {t('hub.listActions.button')}
        {total > 0 && (
          <Badge ml="xs" variant="filled" color={actionColor}>
            {total}
          </Badge>
        )}
      </Button>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon variant="light" color="primary" radius="md" size="lg">
              <IconBell size={18} />
            </ThemeIcon>
            <Stack gap={0}>
              <Text size="sm" fw={700}>
                {t('hub.listActions.title')}
              </Text>
              <Text size="xs" c="dimmed">
                {t('hub.listActions.summary', { total, late })}
              </Text>
            </Stack>
          </Group>
        }
        classNames={{ header: dialogClasses.modalHeader }}
        styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
        size="lg"
        centered
      >
        <Stack gap="sm">
          {query.isLoading && <Text c="dimmed">{t('shared.searching')}</Text>}
          {query.isError && (
            <Button variant="subtle" onClick={() => query.refetch()}>
              {t('common.retry')}
            </Button>
          )}
          {!query.isLoading && !query.isError && items.length === 0 && (
            <Text c="dimmed">{t('hub.listActions.empty')}</Text>
          )}
          {visible.map((item) => {
            const prefix = actionPrefix(item.key);
            const title =
              currentLanguage === 'id'
                ? item.title
                : prefix
                  ? t(`hub.overview.action.${prefix}`)
                  : t('hub.overview.action.other');
            const overdueDays = lateDays(item);
            const [number, ...details] = item.subtitle.split(' · ');
            return (
              <Group
                key={item.key}
                className={classes.row}
                data-severity={item.severity ?? 'ok'}
                justify="space-between"
                wrap="nowrap"
              >
                <Stack gap={2} className={classes.main}>
                  <Text size="sm" fw={600} truncate>
                    {title}
                  </Text>
                  <Text size="xs" c="primary.7" fw={600} truncate>
                    {number}
                  </Text>
                  {details.length > 0 && (
                    <Text size="xs" c="dimmed">
                      {details.join(' · ')}
                    </Text>
                  )}
                  {overdueDays !== null && (
                    <Text size="xs" c={item.severity === 'stale' ? 'red.7' : 'orange.8'} fw={700}>
                      {item.due
                        ? t('hub.overview.lateByDate', {
                            count: overdueDays,
                            date: formatDay(item.due.slice(0, 10), currentLanguage),
                          })
                        : t('hub.overview.lateBy', { count: overdueDays })}
                    </Text>
                  )}
                  {item.due && overdueDays === null && (
                    <Text size="xs" c="dimmed">
                      {t('hub.overview.dueOn', {
                        date: formatDay(item.due.slice(0, 10), currentLanguage),
                      })}
                    </Text>
                  )}
                </Stack>
                <Button
                  size="compact-xs"
                  color={
                    item.severity === 'stale'
                      ? 'red'
                      : item.severity === 'warn'
                        ? 'orange'
                        : 'primary'
                  }
                  onClick={() => {
                    setOpened(false);
                    navigate(actionPath(item.target));
                  }}
                >
                  {currentLanguage === 'id'
                    ? item.cta || t('hub.overview.openAction')
                    : t('hub.overview.openAction')}
                </Button>
              </Group>
            );
          })}
          {items.length > 0 && (
            <Group justify="space-between" className={dialogClasses.footer}>
              <Text size="xs" c="dimmed">
                {t('hub.listActions.showing', {
                  from: (activePage - 1) * PAGE_SIZE + 1,
                  to: Math.min(activePage * PAGE_SIZE, items.length),
                  total: items.length,
                })}
              </Text>
              {pages > 1 && (
                <Pagination total={pages} value={activePage} onChange={setPage} size="sm" />
              )}
            </Group>
          )}
        </Stack>
      </Modal>
    </>
  );
};
