import { useState } from 'react';
import {
  Box,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  IconClock,
  IconCurrencyDollar,
  IconPlus,
  IconReceipt2,
  IconSearch,
  IconTag,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { type ExpenseListParams, type ExpenseStatusFilter } from '@/module/costs/domain/expense';
import { exportExpenseList } from '@/module/costs/infrastructure/expenseExportApi';
import ExpenseActionsCard from '@/module/costs/presentation/components/ExpenseActionsCard';
import ExpenseExportMenu from '@/module/costs/presentation/components/ExpenseExportMenu';
import { useExpenses, useExpenseTags } from '@/module/costs/presentation/hooks/useCostQueries';
import {
  formatExpenseAmount,
  formatExpenseCompactAmount,
} from '@/module/costs/presentation/format';
import { useMyGrants } from '@/module/user-management';
import { routes } from '@/router/routes';
import ExpenseTable from './ExpenseTable';

const EXPENSE_MENU = 'JP-EXP';
const STATUS_FILTERS: ExpenseStatusFilter[] = [
  'pending_verification',
  'pending_approval',
  'returned',
  'rejected',
  'overdue',
  'unpaid',
  'paid',
  'cancelled',
];

export default function ExpenseListPage() {
  const { t, currentLanguage } = useTranslation('costs');
  const navigate = useNavigate();
  const { can, isReady, grants } = useMyGrants();
  const canRead = can(EXPENSE_MENU, 'read') || can('JP-EXP-APR', 'read');
  const canCreate = can(EXPENSE_MENU, 'create');
  const canPay = can('JP-PURCH-PAYREQ', 'create');
  const canCreatePaymentVoucher = can('JP-PURCH-PAY', 'create');
  const [searchInput, setSearchInput] = useState('');
  const [search] = useDebouncedValue(searchInput, 350);
  const [status, setStatus] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const tags = useExpenseTags();
  const [bookedMonthFilter, setBookedMonthFilter] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState('10');
  const filters: ExpenseListParams = {
    search: search.trim() || undefined,
    status: (status || undefined) as ExpenseStatusFilter | undefined,
    tag: tag || undefined,
    bookedThisMonth: bookedMonthFilter || undefined,
  };
  const query = useExpenses({
    ...filters,
    page,
    limit: Number(pageSize),
  });
  const summary = query.data?.summary;
  const statusOptions = STATUS_FILTERS.map((value) => ({ value, label: t(`status.${value}`) }));
  const metrics = [
    {
      key: 'pendingVerification',
      label: t('summary.pendingVerification'),
      value: String(summary?.pendingVerification.count ?? 0),
      detail: `${formatExpenseCompactAmount(summary?.pendingVerification.amount ?? 0, currentLanguage)} · ${t('summary.pendingVerificationDetail')}`,
      icon: IconClock,
      color: 'orange',
    },
    {
      key: 'unpaid',
      label: t('summary.unpaid'),
      value: formatExpenseAmount(summary?.unpaid.amount ?? 0, currentLanguage),
      detail: `${summary?.unpaid.count ?? 0} ${t('summary.unpaidDetail')}`,
      icon: IconCurrencyDollar,
      color: 'violet',
    },
    {
      key: 'thisMonth',
      label: t('summary.thisMonth'),
      value: formatExpenseAmount(summary?.thisMonth ?? 0, currentLanguage),
      detail: t('summary.thisMonthDetail'),
      icon: IconReceipt2,
      color: 'teal',
    },
  ];
  const selectMetric = (key: string) => {
    setBookedMonthFilter(key === 'thisMonth');
    if (key === 'pendingVerification') setStatus('pending_verification');
    else if (key === 'pendingApproval') setStatus('pending_approval');
    else if (key === 'unpaid') setStatus('unpaid');
    else if (key === 'thisMonth') setStatus(null);
    setPage(1);
  };

  if (isReady && !canRead) {
    return (
      <Box p={{ base: 'md', sm: 'xl' }}>
        <EmptyState title={t('errors.forbidden')} description="" />
      </Box>
    );
  }

  return (
    <Box p={{ base: 'md', sm: 'xl' }}>
      <Stack gap="lg">
        <ModuleHeader
          icon={IconReceipt2}
          title={t('title')}
          description={t('description')}
          actions={
            <Group gap="sm" wrap="wrap">
              {canRead && (
                <ExpenseActionsCard
                  enabled={isReady && canRead}
                  permissions={{
                    canUpdateApproval: can('JP-EXP-APR', 'update'),
                    canCreatePaymentRequest: canPay,
                    canCreatePaymentVoucher,
                    isSuperAdmin: grants.isSuperAdmin,
                  }}
                />
              )}
              {canCreate && (
                <Button
                  leftSection={<IconPlus size={16} />}
                  onClick={() => navigate(routes.costs.add)}
                >
                  {t('add')}
                </Button>
              )}
            </Group>
          }
        />

        <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="md">
          {metrics.map(({ key, label, value, detail, icon: MetricIcon, color }) => (
            <Paper
              key={key}
              component="button"
              type="button"
              withBorder
              radius="lg"
              p="md"
              bg="white"
              onClick={() => selectMetric(key)}
              aria-label={`${label}: ${value}`}
              style={{ cursor: 'pointer', textAlign: 'left' }}
            >
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <Stack gap={4}>
                  <Text size="xs" c="dimmed" fw={700} style={{ textTransform: 'uppercase' }}>
                    {label}
                  </Text>
                  <Text fw={700} size="xl" c="dark.8">
                    {value}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {detail}
                  </Text>
                </Stack>
                <ThemeIcon size={36} radius="md" color={color} variant="light">
                  <MetricIcon size={20} />
                </ThemeIcon>
              </Group>
            </Paper>
          ))}
        </SimpleGrid>

        <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
          <Group
            gap="sm"
            align="center"
            wrap="wrap"
            p="md"
            bg="var(--jurnal-color-table-header)"
            style={{ borderBottom: '1px solid var(--jurnal-color-border-subtle)' }}
          >
            <TextInput
              aria-label={t('search')}
              placeholder={t('search')}
              leftSection={<IconSearch size={16} />}
              value={searchInput}
              style={{ flex: '1 1 260px', maxWidth: 420 }}
              onChange={(event) => {
                setSearchInput(event.currentTarget.value);
                setBookedMonthFilter(false);
                setPage(1);
              }}
            />
            <Select
              aria-label={t('table.status')}
              placeholder={t('filterStatus')}
              data={statusOptions}
              clearable
              value={status}
              w={220}
              onChange={(value) => {
                setStatus(value);
                setBookedMonthFilter(false);
                setPage(1);
              }}
            />
            <Select
              aria-label={t('filterTag')}
              placeholder={
                tags.isLoading
                  ? t('filterTagLoading')
                  : tags.isError
                    ? t('filterTagLoadFailed')
                    : tags.data?.length
                      ? t('filterTag')
                      : t('filterTagEmpty')
              }
              leftSection={<IconTag size={16} />}
              data={(tags.data ?? []).map(({ id, name }) => ({ value: id, label: name }))}
              value={tag}
              clearable
              searchable
              disabled={tags.isLoading || tags.isError || !tags.data?.length}
              style={{ width: 216, maxWidth: '100%' }}
              onChange={(value) => {
                setTag(value);
                setBookedMonthFilter(false);
                setPage(1);
              }}
            />
            {canRead && (
              <Box ml="auto">
                <ExpenseExportMenu
                  fileName="Biaya"
                  count={query.data?.totalResults ?? 0}
                  disabled={
                    query.isFetching ||
                    query.isError ||
                    !query.data?.totalResults ||
                    searchInput.trim() !== search.trim()
                  }
                  download={(format) => exportExpenseList(format, filters)}
                />
              </Box>
            )}
          </Group>

          <Box p="md">
            <ExpenseTable
              data={query.data}
              loading={query.isLoading}
              failed={query.isError}
              search={search}
              status={status}
              tag={tag}
              bookedMonthFilter={bookedMonthFilter}
              canCreate={canCreate}
              canPay={canPay}
              page={page}
              pageSize={pageSize}
              onPageSizeChange={(value) => {
                setPageSize(value);
                setPage(1);
              }}
              onPageChange={setPage}
              onRetry={() => query.refetch()}
              onOpen={(id) => navigate(routes.costs.detail.replace(':id', id))}
              onAdd={() => navigate(routes.costs.add)}
              onPaymentRequest={(id) =>
                navigate(`${routes.purchases.paymentRequestAdd}?bill=${encodeURIComponent(id)}`)
              }
            />
          </Box>
        </Paper>
      </Stack>
    </Box>
  );
}
