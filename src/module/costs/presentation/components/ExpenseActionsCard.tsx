import { useState } from 'react';
import { Alert, Box, Button, Group, Paper, Skeleton, Stack, Text } from '@mantine/core';
import { IconAlertCircle, IconChevronDown, IconChevronUp } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type {
  ExpenseActionItem,
  ExpenseActionPermissions,
} from '@/module/costs/domain/expenseActions';
import { useExpenseActionItems } from '@/module/costs/presentation/hooks/useCostQueries';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import { routes } from '@/router/routes';
import classes from './ExpenseActionsCard.module.css';

const VISIBLE_ACTIONS = 5;

interface ExpenseActionsCardProps {
  enabled: boolean;
  permissions: ExpenseActionPermissions;
}

const ExpenseActionRow = ({ item }: Readonly<{ item: ExpenseActionItem }>) => {
  const { t, currentLanguage } = useTranslation('costs');
  const { expense, kind, waitingDays } = item;
  const destination =
    kind === 'payment'
      ? item.paymentRequest
        ? routes.purchases.paymentRequestDetail.replace(':id', item.paymentRequest.id)
        : `${routes.purchases.paymentRequestAdd}?bill=${encodeURIComponent(expense.id)}`
      : routes.costs.detail.replace(':id', expense.id);
  const amount =
    kind === 'payment'
      ? expense.remainingAmount
      : expense.finalAmount > 0
        ? expense.finalAmount
        : expense.total;

  return (
    <Link
      to={destination}
      className={classes.row}
      data-severity={waitingDays !== null && waitingDays > 7 ? 'stale' : 'ok'}
    >
      <Stack gap={3} className={classes.details}>
        <Text size="sm" fw={700}>
          {item.paymentRequest ? t('actions.followPaymentRequest') : t(`actions.kind.${kind}`)}
        </Text>
        <Text size="sm" c="primary.7" fw={600}>
          {expense.transactionNumber}
        </Text>
        {expense.vendor?.name && <Text size="sm">{expense.vendor.name}</Text>}
        {item.paymentRequest && (
          <Text size="xs" c="dimmed">
            {item.paymentRequest.number}
          </Text>
        )}
        {waitingDays !== null && waitingDays > 0 && (
          <Text size="xs" c="dimmed">
            {t('actions.waitingDays', { count: waitingDays })}
          </Text>
        )}
      </Stack>
      <Text fw={700} className={classes.amount}>
        {formatExpenseAmount(amount, currentLanguage)}
      </Text>
      <span className={classes.cta}>
        {item.paymentRequest
          ? t('actions.openPaymentRequest')
          : kind === 'payment'
            ? t('table.paymentRequest')
            : t('actions.openExpense')}
      </span>
    </Link>
  );
};

export default function ExpenseActionsCard({
  enabled,
  permissions,
}: Readonly<ExpenseActionsCardProps>) {
  const { t } = useTranslation('costs');
  const query = useExpenseActionItems(permissions, enabled);
  const [expanded, setExpanded] = useState(false);
  const items = query.data ?? [];
  const visible = expanded ? items : items.slice(0, VISIBLE_ACTIONS);

  return (
    <Paper withBorder radius="lg" p={0} bg="white" className={classes.card}>
      <Group justify="space-between" align="flex-start" p="md" wrap="nowrap">
        <Box>
          <Text fw={700}>{t('actions.title')}</Text>
          <Text size="xs" c="dimmed">
            {t('actions.subtitle')}
          </Text>
        </Box>
        <Text size="sm" fw={700} c="dark.8" ta="right" style={{ flexShrink: 0 }}>
          {t('actions.count', { count: items.length })}
        </Text>
      </Group>

      <div className={classes.list} id="expense-action-list">
        {query.isLoading && (
          <Stack gap={0}>
            <Skeleton height={84} />
            <Skeleton height={84} mt={1} />
          </Stack>
        )}
        {query.isError && (
          <Alert
            color="red"
            variant="light"
            icon={<IconAlertCircle size={18} />}
            title={t('actions.loadFailed')}
            mx="md"
            mb="md"
          >
            <Button size="xs" variant="light" color="red" onClick={() => query.refetch()}>
              {t('actions.retry')}
            </Button>
          </Alert>
        )}
        {!query.isLoading && !query.isError && items.length === 0 && (
          <Box px="md" pb="md">
            <Text size="sm" fw={600}>
              {t('actions.emptyTitle')}
            </Text>
            <Text size="sm" c="dimmed">
              {t('actions.emptyDescription')}
            </Text>
          </Box>
        )}
        {!query.isLoading && !query.isError && visible.length > 0 && (
          <Stack gap={0}>
            {visible.map((item) => (
              <ExpenseActionRow key={item.key} item={item} />
            ))}
          </Stack>
        )}
      </div>

      {items.length > VISIBLE_ACTIONS && (
        <button
          type="button"
          className={classes.more}
          aria-expanded={expanded}
          aria-controls="expense-action-list"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t('actions.showFewer') : t('actions.showAll')}
          {expanded ? (
            <IconChevronUp size={16} aria-hidden />
          ) : (
            <IconChevronDown size={16} aria-hidden />
          )}
        </button>
      )}
    </Paper>
  );
}
