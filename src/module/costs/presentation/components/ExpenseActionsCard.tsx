import dialogClasses from '@/components/NeedActionsDialog/NeedActionsDialog.module.css';
import { useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  Group,
  Modal,
  Pagination,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { IconAlertCircle, IconBell } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { expenseStatusKey } from '@/module/costs/domain/expense';
import type {
  ExpenseActionItem,
  ExpenseActionPermissions,
} from '@/module/costs/domain/expenseActions';
import { useExpenseActionItems } from '@/module/costs/presentation/hooks/useCostQueries';
import { routes } from '@/router/routes';
import classes from './ExpenseActionsCard.module.css';

const VISIBLE_ACTIONS = 5;
type ActionFilter = 'all' | 'longRunning' | 'overdue' | 'new';
type ActionCategory = Exclude<ActionFilter, 'all'>;

const getActionFilter = (item: ExpenseActionItem): ActionCategory => {
  if (expenseStatusKey(item.expense) === 'overdue') return 'overdue';
  if (item.waitingDays !== null && item.waitingDays > 7) return 'longRunning';
  return 'new';
};

interface ExpenseActionsCardProps {
  enabled: boolean;
  permissions: ExpenseActionPermissions;
}

const ExpenseActionRow = ({
  item,
  onOpen,
}: Readonly<{ item: ExpenseActionItem; onOpen: () => void }>) => {
  const { t } = useTranslation('costs');
  const { expense, kind, waitingDays, paymentRequest } = item;
  const isPayment = kind === 'payment';
  const canIssueVoucher = paymentRequest?.status.trim().toUpperCase() === 'APPROVED';
  const destination = isPayment
    ? paymentRequest
      ? canIssueVoucher
        ? `${routes.purchases.paymentAdd}?request=${encodeURIComponent(paymentRequest.id)}`
        : routes.purchases.paymentRequestDetail.replace(':id', paymentRequest.id)
      : `${routes.purchases.paymentRequestAdd}?bill=${encodeURIComponent(expense.id)}`
    : routes.costs.detail.replace(':id', expense.id);
  const isOverdue = expenseStatusKey(expense) === 'overdue';
  const isLongRunning = waitingDays !== null && waitingDays > 7 && !isOverdue;
  const severity = isOverdue ? 'overdue' : isLongRunning ? 'stale' : 'ok';
  const actionLabel = paymentRequest
    ? t('actions.followPaymentRequest')
    : t(`actions.kind.${kind}`);
  const actionButtonLabel =
    kind === 'verify'
      ? t('actions.cta.verify')
      : kind === 'approve'
        ? t('actions.cta.approve')
        : canIssueVoucher
          ? t('actions.cta.issuePaymentVoucher')
          : paymentRequest
            ? t('actions.cta.viewPaymentRequest')
            : t('actions.cta.createPaymentRequest');

  return (
    <Group className={classes.row} data-severity={severity} justify="space-between" wrap="nowrap">
      <Stack gap={2} className={classes.details}>
        <Text size="sm" fw={600}>
          {actionLabel}
        </Text>
        <Text size="xs" c="primary.7" fw={600}>
          {expense.transactionNumber}
        </Text>
        {expense.vendor?.name && (
          <Text size="xs" c="dimmed">
            {expense.vendor.name}
          </Text>
        )}
        {paymentRequest && (
          <Text size="xs" c="dimmed">
            {paymentRequest.number}
          </Text>
        )}
        {waitingDays !== null && (
          <Text size="xs" c={isOverdue ? 'red.8' : isLongRunning ? 'orange.8' : 'dimmed'}>
            {waitingDays === 0
              ? t('actions.waitingToday')
              : t('actions.waitingDays', { count: waitingDays })}
          </Text>
        )}
      </Stack>
      <Button
        component={Link}
        to={destination}
        size="compact-xs"
        color={isOverdue ? 'red' : isLongRunning ? 'orange' : 'primary'}
        className={classes.action}
        onClick={onOpen}
      >
        {actionButtonLabel}
      </Button>
    </Group>
  );
};

export default function ExpenseActionsCard({
  enabled,
  permissions,
}: Readonly<ExpenseActionsCardProps>) {
  const { t } = useTranslation('costs');
  const query = useExpenseActionItems(permissions, enabled);
  const [opened, setOpened] = useState(false);
  const [filter, setFilter] = useState<ActionFilter>('all');
  const [page, setPage] = useState(1);
  const items = query.data ?? [];
  const counts: Record<ActionFilter, number> = {
    all: items.length,
    longRunning: items.filter((item) => getActionFilter(item) === 'longRunning').length,
    overdue: items.filter((item) => getActionFilter(item) === 'overdue').length,
    new: items.filter((item) => getActionFilter(item) === 'new').length,
  };
  const filteredItems =
    filter === 'all' ? items : items.filter((item) => getActionFilter(item) === filter);
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / VISIBLE_ACTIONS));
  const currentPage = Math.min(page, totalPages);
  const visible = filteredItems.slice(
    (currentPage - 1) * VISIBLE_ACTIONS,
    currentPage * VISIBLE_ACTIONS
  );
  const segmentOptions = (['all', 'longRunning', 'overdue', 'new'] as const).map((value) => ({
    value,
    label: t(`actions.filters.${value}`, { count: counts[value] }),
  }));
  const showingFrom = filteredItems.length === 0 ? 0 : (currentPage - 1) * VISIBLE_ACTIONS + 1;
  const showingTo = (currentPage - 1) * VISIBLE_ACTIONS + visible.length;
  const actionColor = items.length > 0 ? 'red' : 'primary';

  if (!query.isLoading && !query.isError && items.length === 0) return null;

  return (
    <>
      <Button
        variant="light"
        color={actionColor}
        leftSection={<IconBell size={18} />}
        loading={query.isLoading}
        onClick={() => {
          setFilter('all');
          setPage(1);
          setOpened(true);
        }}
      >
        {t('actions.trigger')}
        {items.length > 0 && (
          <Badge ml="xs" size="sm" color={actionColor} variant="filled">
            {items.length}
          </Badge>
        )}
      </Button>

      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        centered
        size="lg"
        title={
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon size={32} radius="md" color="primary" variant="light">
              <IconBell size={16} />
            </ThemeIcon>
            <Box>
              <Text size="sm" fw={700}>
                {t('actions.title')}
              </Text>
              <Text size="xs" c="dimmed">
                {items.length === 1
                  ? t('actions.modalSubtitleOne')
                  : t('actions.modalSubtitleMany', { count: items.length })}
              </Text>
            </Box>
          </Group>
        }
        classNames={{ header: dialogClasses.modalHeader }}
        styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
        closeButtonProps={{ 'aria-label': t('actions.close') }}
      >
        {!query.isLoading && !query.isError && items.length > 0 && (
          <SegmentedControl
            fullWidth
            size="sm"
            data={segmentOptions}
            value={filter}
            aria-label={t('actions.filterLabel')}
            onChange={(value) => {
              setFilter(value as ActionFilter);
              setPage(1);
            }}
            mb="md"
          />
        )}

        <div className={classes.list} id="expense-action-list">
          {query.isLoading && (
            <Stack gap="xs">
              <Skeleton height={72} />
              <Skeleton height={72} />
            </Stack>
          )}
          {query.isError && (
            <Alert
              color="red"
              variant="light"
              icon={<IconAlertCircle size={18} />}
              title={t('actions.loadFailed')}
            >
              <Button size="xs" variant="light" color="red" onClick={() => query.refetch()}>
                {t('actions.retry')}
              </Button>
            </Alert>
          )}
          {!query.isLoading && !query.isError && filteredItems.length === 0 && (
            <Box py="md">
              <Text size="sm" fw={600}>
                {items.length === 0 ? t('actions.emptyTitle') : t('actions.emptyFilterTitle')}
              </Text>
              <Text size="sm" c="dimmed">
                {items.length === 0
                  ? t('actions.emptyDescription')
                  : t('actions.emptyFilterDescription')}
              </Text>
            </Box>
          )}
          {!query.isLoading && !query.isError && visible.length > 0 && (
            <Stack gap="xs">
              {visible.map((item) => (
                <ExpenseActionRow key={item.key} item={item} onOpen={() => setOpened(false)} />
              ))}
            </Stack>
          )}
        </div>

        {!query.isLoading && !query.isError && (
          <Group justify="space-between" className={`${classes.footer} ${dialogClasses.footer}`}>
            <Text size="xs" c="dimmed">
              {t('actions.showing', {
                from: showingFrom,
                to: showingTo,
                total: filteredItems.length,
              })}
            </Text>
            {totalPages > 1 && (
              <Pagination value={currentPage} total={totalPages} onChange={setPage} size="sm" />
            )}
          </Group>
        )}
      </Modal>
    </>
  );
}
