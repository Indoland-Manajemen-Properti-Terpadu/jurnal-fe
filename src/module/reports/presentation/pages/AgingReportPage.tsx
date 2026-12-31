import { useState } from 'react';
import {
  Alert,
  Anchor,
  Box,
  Button,
  Group,
  Menu,
  Paper,
  Select,
  Skeleton,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  IconAlertTriangle,
  IconChevronDown,
  IconDownload,
  IconFileSpreadsheet,
  IconFileTypeCsv,
  IconFileTypePdf,
  IconPrinter,
  IconRefresh,
  IconReportAnalytics,
  IconSearch,
} from '@tabler/icons-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ErrorAlert } from '@/components/ErrorAlert';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import { routes } from '@/router/routes';
import {
  agingDateOf,
  isAgingDate,
  jakartaToday,
  type AgingPeriod,
} from '@/module/reports/domain/agingPeriod';
import { formatMoney } from '@/module/reports/domain/reportFormat';
import type {
  AgingBucket,
  AgingGroup,
  AgingKind,
  AgingTableFilters,
} from '@/module/reports/domain/agingReport.types';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import { ReportRequestError } from '@/module/reports/infrastructure/reportRequest';
import { ReportPageHeader } from '@/module/reports/presentation/components/shared/ReportPageHeader';
import { ReportBackButton } from '@/module/reports/presentation/components/shared/ReportBackButton';
import { AgingPeriodFilter } from '@/module/reports/presentation/components/aging/AgingPeriodFilter';
import { AgingReconciliation } from '@/module/reports/presentation/components/aging/AgingReconciliation';
import { AgingReportTable } from '@/module/reports/presentation/components/aging/AgingReportTable';
import { AgingSummary } from '@/module/reports/presentation/components/aging/AgingSummary';
import { useAgingExport } from '@/module/reports/presentation/hooks/useAgingExport';
import classes from './AgingReportPage.module.css';

const menuId: Record<AgingKind, string> = {
  receivable: 'JP-GL-AR-AGING',
  payable: 'JP-GL-AP-AGING',
};

export default function AgingReportPage({ kind }: { kind: AgingKind }) {
  const { t } = useTranslation('reports');
  const { can, isReady } = useMyGrants();
  const [searchParams] = useSearchParams();
  const today = jakartaToday();
  const allowed = !isReady || can(menuId[kind], 'read');

  // `period` is what the filter shows, `asOf` what the report is calculated for: an empty, future or
  // unfinished date leaves the report on its last valid date.
  const [period, setPeriod] = useState<AgingPeriod>(() => {
    const requested = searchParams.get('asOf');
    return isAgingDate(requested, today) && requested !== today
      ? { preset: 'custom', date: requested }
      : { preset: 'this_month', date: today };
  });
  const [asOf, setAsOf] = useState(() => agingDateOf(period, today) ?? today);
  const [groupBy, setGroupBy] = useState<AgingGroup>('party');
  const [bucket, setBucket] = useState<AgingBucket | null>(null);
  const [search, setSearch] = useState('');
  const [querySearch] = useDebouncedValue(search.trim(), 300);

  const filters: AgingTableFilters = { kind, asOf, groupBy, bucket, search: querySearch };
  const filterKey = [asOf, groupBy, bucket, querySearch].join('|');
  // The page and the opened rows belong to one set of filters; another set starts over.
  const [position, setPosition] = useState({ filterKey, page: 1, expanded: [] as string[] });
  const { page, expanded } =
    position.filterKey === filterKey ? position : { page: 1, expanded: [] as string[] };

  const overviewQuery = useQuery({
    queryKey: ['aging-report', kind, 'overview', asOf],
    queryFn: ({ signal }) => agingReportApi.getOverview({ kind, asOf }, signal),
    enabled: allowed,
    placeholderData: keepPreviousData,
  });
  const rowsQuery = useQuery({
    queryKey: ['aging-report', kind, 'rows', asOf, groupBy, bucket, querySearch, page],
    queryFn: async ({ signal }) => ({
      page: await agingReportApi.getRows(filters, page, signal),
      filters,
    }),
    enabled: allowed,
    placeholderData: keepPreviousData,
  });
  const overview = overviewQuery.data;
  const table = rowsQuery.data;
  const error = overviewQuery.error ?? rowsQuery.error;
  const files = useAgingExport(kind, asOf, overview?.summary.invoiceCount ?? 0);
  const canExport = Boolean(overview) && !overviewQuery.isPlaceholderData && !files.isPending;

  const changePeriod = (next: AgingPeriod) => {
    setPeriod(next);
    const date = agingDateOf(next, today);
    if (isAgingDate(date, today)) setAsOf(date);
  };
  const toggle = (id: string) =>
    setPosition({
      filterKey,
      page,
      expanded: expanded.includes(id) ? expanded.filter((item) => item !== id) : [...expanded, id],
    });
  const money = (value: number) => formatMoney(value, overview?.precision ?? 2);
  const party = kind === 'receivable' ? 'customer' : 'vendor';
  const isNarrowed = Boolean(bucket || querySearch);

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <Box>
            <ReportBackButton label={t('common.backToReportCenter')} plain />
          </Box>
          <ReportPageHeader
            showBackButton={false}
            icon={IconReportAnalytics}
            title={t(`aging.${kind}.title`)}
            description={t(`aging.${kind}.description`)}
            actions={
              <Group gap="xs">
                <Button
                  variant="default"
                  leftSection={<IconPrinter size={16} />}
                  disabled={!canExport}
                  onClick={files.print}
                >
                  {t('aging.print')}
                </Button>
                <Menu position="bottom-end" shadow="md" width={200} withinPortal>
                  <Menu.Target>
                    <Button
                      size="sm"
                      variant="default"
                      radius="md"
                      rightSection={<IconChevronDown size={14} />}
                      leftSection={<IconDownload size={16} />}
                      loading={files.isExporting}
                      disabled={!canExport}
                    >
                      {t('aging.export')}
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>{t('aging.chooseExportFormat')}</Menu.Label>
                    <Menu.Item
                      leftSection={<IconFileTypePdf size={16} />}
                      onClick={() => files.exportFile('pdf')}
                    >
                      {t('aging.formatPdf')}
                    </Menu.Item>
                    <Menu.Item
                      leftSection={<IconFileSpreadsheet size={16} />}
                      onClick={() => files.exportFile('xlsx')}
                    >
                      {t('aging.formatXlsx')}
                    </Menu.Item>
                    <Menu.Item
                      leftSection={<IconFileTypeCsv size={16} />}
                      onClick={() => files.exportFile('csv')}
                    >
                      {t('aging.formatCsv')}
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Group>
            }
          />

          {!allowed && (
            <ErrorAlert title={t('aging.noAccess')} message={t('aging.noAccessMessage')} />
          )}
          {allowed && (
            <Paper withBorder radius="lg" p="lg">
              <AgingPeriodFilter period={period} today={today} onChange={changePeriod} />
            </Paper>
          )}

          {allowed && error && (
            <Alert
              color="red"
              title={
                error instanceof ReportRequestError && error.status === 404
                  ? t('aging.notAvailable')
                  : t('aging.loadFailed')
              }
              icon={<IconAlertTriangle size={18} />}
            >
              <Group justify="space-between">
                <Text size="sm">{error.message}</Text>
                <Button
                  variant="light"
                  color="red"
                  leftSection={<IconRefresh size={16} />}
                  onClick={() => {
                    if (overviewQuery.isError) overviewQuery.refetch();
                    if (rowsQuery.isError) rowsQuery.refetch();
                  }}
                >
                  {t('aging.retry')}
                </Button>
              </Group>
            </Alert>
          )}

          {allowed && overviewQuery.isPending && <Skeleton height={230} radius="lg" />}
          {allowed && overview && (
            <AgingSummary
              overview={overview}
              // Also when a date is opened again: its figures may have changed since.
              calculatingDate={overviewQuery.isFetching ? asOf : null}
              bucket={bucket}
              onBucketChange={setBucket}
            />
          )}

          {allowed && rowsQuery.isPending && <Skeleton height={400} radius="lg" />}
          {allowed && table && (
            <Paper withBorder radius="lg" p={0} className={classes.tableFrame}>
              <Group px="md" py="sm" gap="sm">
                <TextInput
                  aria-label={t('aging.search')}
                  placeholder={t('aging.searchPlaceholder')}
                  value={search}
                  maxLength={200}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                  leftSection={<IconSearch size={16} />}
                  className={classes.search}
                />
                <Select
                  aria-label={t('aging.groupBy')}
                  value={groupBy}
                  onChange={(value) => value && setGroupBy(value as AgingGroup)}
                  data={[
                    { value: 'party', label: t(`aging.by.${party}`) },
                    { value: 'invoice', label: t('aging.by.invoice') },
                    ...(kind === 'receivable'
                      ? [{ value: 'unit', label: t('aging.by.unit') }]
                      : []),
                  ]}
                  allowDeselect={false}
                  w={170}
                />
                {bucket && (
                  <Button
                    variant="default"
                    size="compact-sm"
                    radius="xl"
                    onClick={() => setBucket(null)}
                  >
                    {t('aging.clearBucket', { bucket: t(`aging.bucket.${bucket}`) })}
                  </Button>
                )}
                <Anchor
                  component={Link}
                  to={kind === 'receivable' ? routes.sales.receivables : routes.purchases.payables}
                  size="sm"
                  ml="auto"
                >
                  {t(`aging.${kind}.workbench`)}
                </Anchor>
              </Group>
              <Box
                className={classes.result}
                data-pending={rowsQuery.isFetching || undefined}
                aria-busy={rowsQuery.isFetching}
              >
                <AgingReportTable
                  data={table.page}
                  filters={table.filters}
                  expanded={expanded}
                  onToggle={toggle}
                  onPageChange={(next) => setPosition({ filterKey, page: next, expanded: [] })}
                />
              </Box>
              {overview && !isNarrowed && (
                <Box
                  className={classes.result}
                  data-pending={overviewQuery.isFetching || undefined}
                >
                  <AgingReconciliation
                    report={overview}
                    kind={kind}
                    canViewLedger={isReady && can('JP-GL', 'read')}
                    money={money}
                  />
                  {overview.outsideAging.length > 0 && (
                    <Stack gap="xs" px="md" pb="md">
                      <Text size="sm" fw={600}>
                        {t('aging.outsideAging')}
                      </Text>
                      {overview.outsideAging.map((item) => (
                        <Group key={item.accountNumber} justify="space-between">
                          <Text size="sm">
                            {item.label} ({item.accountNumber})
                          </Text>
                          <Text size="sm" fw={600}>
                            {money(item.amount)}
                          </Text>
                        </Group>
                      ))}
                    </Stack>
                  )}
                </Box>
              )}
            </Paper>
          )}
          {allowed && overview?.futureInvoices && overview.futureInvoices.count > 0 && (
            <Alert color="blue">
              {t('aging.futureInvoices', {
                count: overview.futureInvoices.count,
                amount: money(overview.futureInvoices.amount),
              })}
            </Alert>
          )}
        </Stack>
      </Box>
    </AppShellLayout>
  );
}
