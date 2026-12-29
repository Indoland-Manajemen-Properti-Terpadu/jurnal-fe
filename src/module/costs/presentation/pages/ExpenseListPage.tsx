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
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { periodFromUrl, PurchasePeriodFilter, type PurchasePeriodKey } from '@/module/purchases';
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
  const { t: purchaseText } = useTranslation('purchases');
  const navigate = useNavigate();
  const [urlParams, setUrlParams] = useSearchParams();
  const periodState = periodFromUrl(urlParams);
  const updateUrl = (values: Record<string, string | null>) => {
    const next = new URLSearchParams(urlParams);
    Object.entries(values).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key)
    );
    setUrlParams(next, { replace: true });
  };
  const setPeriod = (period: PurchasePeriodKey) => {
    setPage(1);
    updateUrl({
      period,
      startDate: null,
      endDate: null,
      page: null,
    });
  };
  const setDate = (bound: 'startDate' | 'endDate', value: string) => {
    setPage(1);
    const other = bound === 'startDate' ? 'endDate' : 'startDate';
    const otherValue = periodState[other];
    updateUrl({
      period: 'custom',
      [bound]: value,
      [other]:
        value && otherValue && (bound === 'startDate' ? value > otherValue : value < otherValue)
          ? value
          : otherValue,
      page: null,
    });
  };
  const { can, isReady, grants } = useMyGrants();
  const canRead = can(EXPENSE_MENU, 'read') || can('JP-EXP-APR', 'read');
  const canCreate = can(EXPENSE_MENU, 'create');
  const canPay = can('JP-PURCH-PAYREQ', 'create');
  const canCreatePaymentVoucher = can('JP-PURCH-PAY', 'create');
  const [searchInput, setSearchInput] = useState(() => urlParams.get('search') ?? '');
  const [search] = useDebouncedValue(searchInput, 350);
  const [status, setStatus] = useState<string | null>(() => urlParams.get('status'));
  const [tag, setTag] = useState<string | null>(() => urlParams.get('tag'));
  const tags = useExpenseTags();
  const [bookedMonthFilter, setBookedMonthFilter] = useState(
    () => urlParams.get('bookedThisMonth') === 'true'
  );
  const [page, setPage] = useState(() => Math.max(1, Number(urlParams.get('page')) || 1));
  const [pageSize, setPageSize] = useState(() => urlParams.get('limit') ?? '10');
  const filters: ExpenseListParams = {
    period: periodState.period,
    ...(periodState.period === 'custom'
      ? {
          startDate: periodState.startDate || undefined,
          endDate: periodState.endDate || undefined,
        }
      : {}),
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
      label: t('summary.postedInPeriod', {
        period: purchaseText(`period.options.${periodState.period}`),
      }),
      value: formatExpenseAmount(summary?.thisMonth ?? 0, currentLanguage),
      detail: t('summary.thisMonthDetail'),
      icon: IconReceipt2,
      color: 'teal',
    },
  ];
  const selectMetric = (key: string) => {
    const filterBookedThisMonth = key === 'thisMonth' && periodState.period === 'this_month';
    setBookedMonthFilter(filterBookedThisMonth);
    if (key === 'pendingVerification') setStatus('pending_verification');
    else if (key === 'pendingApproval') setStatus('pending_approval');
    else if (key === 'unpaid') setStatus('unpaid');
    else if (key === 'thisMonth') setStatus(null);
    setPage(1);
    updateUrl({
      status:
        key === 'pendingVerification'
          ? 'pending_verification'
          : key === 'pendingApproval'
            ? 'pending_approval'
            : key === 'unpaid'
              ? 'unpaid'
              : null,
      bookedThisMonth: filterBookedThisMonth ? 'true' : null,
      page: null,
    });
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
          {metrics.map(({ key, label, value, detail, icon: MetricIcon, color }) => {
            const canSelect = key !== 'thisMonth' || periodState.period === 'this_month';
            return (
              <Paper
                key={key}
                component={canSelect ? 'button' : 'div'}
                type={canSelect ? 'button' : undefined}
                withBorder
                radius="lg"
                p="md"
                bg="white"
                onClick={canSelect ? () => selectMetric(key) : undefined}
                aria-label={`${label}: ${value}`}
                style={{ cursor: canSelect ? 'pointer' : 'default', textAlign: 'left' }}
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
            );
          })}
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
                updateUrl({ search: event.currentTarget.value, bookedThisMonth: null, page: null });
                setBookedMonthFilter(false);
                setPage(1);
              }}
            />
            <PurchasePeriodFilter
              period={periodState.period}
              startDate={periodState.startDate}
              endDate={periodState.endDate}
              onPeriodChange={setPeriod}
              onDateChange={setDate}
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
                updateUrl({ status: value, bookedThisMonth: null, page: null });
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
                updateUrl({ tag: value, bookedThisMonth: null, page: null });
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
          {searchInput.trim() && (
            <Text size="xs" c="dimmed" px="md" pt="xs">
              {purchaseText('period.searchAllDates')}
            </Text>
          )}

          <Box p="md">
            <ExpenseTable
              data={query.data}
              loading={query.isLoading}
              failed={query.isError}
              search={search}
              status={status}
              tag={tag}
              bookedMonthFilter={bookedMonthFilter}
              periodFiltered={periodState.period !== 'all'}
              canCreate={canCreate}
              canPay={canPay}
              page={page}
              pageSize={pageSize}
              onPageSizeChange={(value) => {
                setPageSize(value);
                updateUrl({ limit: value, page: null });
                setPage(1);
              }}
              onPageChange={(value) => {
                setPage(value);
                updateUrl({ page: value === 1 ? null : String(value) });
              }}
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
