import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Menu,
  Paper,
  Select,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import {
  IconChevronLeft,
  IconChevronRight,
  IconCurrencyDollar,
  IconDotsVertical,
  IconEye,
  IconPlus,
  IconReceipt2,
} from '@tabler/icons-react';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { useTranslation } from '@/i18n';
import type { Expense, ExpenseListResponse } from '@/module/costs/domain/expense';
import { activePaymentRequest } from '@/module/costs/domain/expenseActions';
import { expenseCategoryLabel, expenseStatusKey } from '@/module/costs/domain/expense';
import {
  expenseStatusTone,
  formatExpenseAmount,
  formatExpenseDate,
} from '@/module/costs/presentation/format';

interface ExpenseTableProps {
  data?: ExpenseListResponse;
  loading: boolean;
  failed: boolean;
  search: string;
  status: string | null;
  tag: string | null;
  bookedMonthFilter: boolean;
  periodFiltered: boolean;
  canCreate: boolean;
  canPay: boolean;
  page: number;
  pageSize: string;
  onPageSizeChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onOpen: (id: string) => void;
  onAdd: () => void;
  onPaymentRequest: (id: string) => void;
}

export default function ExpenseTable({
  data,
  loading,
  failed,
  search,
  status,
  tag,
  bookedMonthFilter,
  periodFiltered,
  canCreate,
  canPay,
  page,
  pageSize,
  onPageSizeChange,
  onPageChange,
  onRetry,
  onOpen,
  onAdd,
  onPaymentRequest,
}: Readonly<ExpenseTableProps>) {
  const { t, currentLanguage } = useTranslation('costs');
  const hasFilters = Boolean(search || status || tag || bookedMonthFilter || periodFiltered);
  const totalResults = data?.totalResults ?? 0;
  const totalPages = Math.max(data?.totalPages ?? 0, 1);
  const numericPageSize = Number(pageSize);
  const from = totalResults === 0 ? 0 : (page - 1) * numericPageSize + 1;
  const to = Math.min(page * numericPageSize, totalResults);

  const row = (expense: Expense) => {
    const firstLine = expense.items[0];
    const statusKey = expenseStatusKey(expense);
    const waiting =
      expense.expenseStage === 'PENDING_APPROVAL' ? expense.pendingApprovers[0] : undefined;
    const approvalTotal = (expense.approvalStage ?? 0) + expense.pendingApprovers.length;
    const canRequestPayment =
      expense.expenseStage === 'POSTED' &&
      expense.remainingAmount > 0 &&
      canPay &&
      !activePaymentRequest(expense);
    const statusText =
      expense.expenseStage === 'PENDING_APPROVAL' && waiting
        ? `${t('status.pending_approval')} · ${waiting.name} (${(expense.approvalStage ?? 0) + 1}/${approvalTotal})`
        : t(`status.${statusKey}`);
    const rejectedPaymentRequestCount = expense.paymentRequestRefs.filter(
      (request) => request.status.trim().toUpperCase() === 'REJECTED' || Boolean(request.rejectedAt)
    ).length;
    const rejectedPaymentRequestLabel = t('table.rejectedPaymentRequestCount', {
      count: rejectedPaymentRequestCount,
    });
    const rowAriaLabel =
      rejectedPaymentRequestCount > 0
        ? `${expense.transactionNumber}, ${statusText}, ${t('table.paymentRequestColumn')}: ${rejectedPaymentRequestLabel}`
        : `${expense.transactionNumber}, ${statusText}`;

    return (
      <Table.Tr
        key={expense.id}
        onClick={() => onOpen(expense.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') onOpen(expense.id);
        }}
        tabIndex={0}
        role="button"
        aria-label={rowAriaLabel}
        style={{ cursor: 'pointer' }}
      >
        <Table.Td>
          <Stack gap={2}>
            <Text size="sm" fw={600} c="primary.7">
              {expense.transactionNumber}
            </Text>
            <Text size="xs" c="dimmed">
              {formatExpenseDate(expense.transactionDate, currentLanguage)}
            </Text>
          </Stack>
        </Table.Td>
        <Table.Td>
          <Text size="sm" fw={500}>
            {expense.vendor?.name || '—'}
          </Text>
          {expense.vendorInvoiceNumber && (
            <Text size="xs" c="dimmed">
              {expense.vendorInvoiceNumber}
            </Text>
          )}
          <Badge mt={4} size="xs" variant="light" color={expense.paidDirect ? 'teal' : 'gray'}>
            {t(expense.paidDirect ? 'form.paidDirect' : 'form.payLater')}
          </Badge>
        </Table.Td>
        <Table.Td>
          <Text size="sm">
            {firstLine ? expenseCategoryLabel(firstLine.expenseCategory, currentLanguage) : '—'}
          </Text>
          {expense.items.length > 1 && (
            <Text size="xs" c="dimmed">
              +{expense.items.length - 1} {currentLanguage === 'en' ? 'more' : 'lainnya'}
            </Text>
          )}
        </Table.Td>
        <Table.Td ta="right">
          <Text size="sm" fw={600}>
            {formatExpenseAmount(expense.total, currentLanguage)}
          </Text>
        </Table.Td>
        <Table.Td ta="right">
          <Text size="sm" c={expense.remainingAmount > 0 ? 'dark.7' : 'dimmed'}>
            {expense.expenseStage === 'POSTED'
              ? formatExpenseAmount(expense.remainingAmount, currentLanguage)
              : '—'}
          </Text>
        </Table.Td>
        <Table.Td>
          {expense.paidDirect ? '—' : formatExpenseDate(expense.dueDate, currentLanguage)}
        </Table.Td>
        <Table.Td>
          <Badge color={expenseStatusTone(statusKey)} variant="light" radius="sm">
            {statusText}
          </Badge>
        </Table.Td>
        <Table.Td>
          {rejectedPaymentRequestCount > 0 ? (
            <Badge color="red" variant="light" radius="sm" size="xs">
              {rejectedPaymentRequestLabel}
            </Badge>
          ) : (
            '—'
          )}
        </Table.Td>
        <Table.Td onClick={(event) => event.stopPropagation()}>
          <Menu withinPortal position="bottom-end">
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                color="gray"
                aria-label={t('table.rowActions')}
                onKeyDown={(event) => event.stopPropagation()}
              >
                <IconDotsVertical size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconEye size={16} />} onClick={() => onOpen(expense.id)}>
                {t('table.view')}
              </Menu.Item>
              {canRequestPayment && (
                <Menu.Item
                  leftSection={<IconCurrencyDollar size={16} />}
                  onClick={() => onPaymentRequest(expense.id)}
                >
                  {t('table.paymentRequest')}
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        </Table.Td>
      </Table.Tr>
    );
  };

  return (
    <>
      <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer minWidth={1150} type="native">
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('table.expense')}</Table.Th>
                <Table.Th>{t('table.recipient')}</Table.Th>
                <Table.Th>{t('table.category')}</Table.Th>
                <Table.Th ta="right">{t('table.invoiceValue')}</Table.Th>
                <Table.Th ta="right">{t('table.remaining')}</Table.Th>
                <Table.Th>{t('table.dueDate')}</Table.Th>
                <Table.Th>{t('table.status')}</Table.Th>
                <Table.Th>{t('table.paymentRequestColumn')}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={9}>
                    <Text ta="center" c="dimmed" py="xl">
                      {t('detail.loading')}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : failed ? (
                <Table.Tr>
                  <Table.Td colSpan={9}>
                    <EmptyState
                      title={t('errors.load')}
                      description=""
                      actionLabel={currentLanguage === 'en' ? 'Try again' : 'Coba lagi'}
                      onAction={onRetry}
                    />
                  </Table.Td>
                </Table.Tr>
              ) : data?.items.length ? (
                data.items.map(row)
              ) : (
                <Table.Tr>
                  <Table.Td colSpan={9}>
                    <EmptyState
                      title={t('table.emptyTitle')}
                      description={
                        hasFilters ? t('table.emptyFiltered') : t('table.emptyDescription')
                      }
                      icon={<IconReceipt2 size={30} />}
                      actionLabel={!hasFilters && canCreate ? t('add') : undefined}
                      actionIcon={<IconPlus size={14} />}
                      onAction={!hasFilters && canCreate ? onAdd : undefined}
                    />
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Box p="sm" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}>
          <Group justify="space-between" gap="sm" wrap="wrap">
            <Text size="sm" c="dimmed">
              {t('table.showing', { from, to, total: totalResults })}
            </Text>
            <Group gap="xs" ml="auto">
              <Select
                aria-label={t('table.perPage')}
                value={pageSize}
                data={['10', '25', '50'].map((value) => ({
                  value,
                  label: `${value} / ${t('table.perPageShort')}`,
                }))}
                allowDeselect={false}
                w={100}
                onChange={(value) => onPageSizeChange(value || '10')}
              />
              <ActionIcon
                variant="default"
                aria-label={t('table.previousPage')}
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                <IconChevronLeft size={16} />
              </ActionIcon>
              <Button
                variant="filled"
                color="primary"
                size="compact-md"
                px="sm"
                aria-current="page"
                onClick={() => onPageChange(page)}
              >
                {page}
              </Button>
              <ActionIcon
                variant="default"
                aria-label={t('table.nextPage')}
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                <IconChevronRight size={16} />
              </ActionIcon>
            </Group>
          </Group>
        </Box>
      </Paper>
    </>
  );
}
