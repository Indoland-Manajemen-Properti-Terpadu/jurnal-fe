import { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Group,
  Menu,
  Paper,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useDebouncedValue } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import {
  IconAlertTriangle,
  IconArrowRight,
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
import { parseDayFirstDate } from '@/utils/parseDayFirstDate';
import {
  formatAgingCompactMoney,
  formatAgingPercent,
  formatMoney,
} from '@/module/reports/domain/reportFormat';
import type { AgingFilters, AgingKind } from '@/module/reports/domain/agingReport.types';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import { ReportRequestError } from '@/module/reports/infrastructure/reportRequest';
import { saveBlob } from '@/module/reports/infrastructure/saveBlob';
import { ReportPageHeader } from '@/module/reports/presentation/components/shared/ReportPageHeader';
import { ReportBackButton } from '@/module/reports/presentation/components/shared/ReportBackButton';
import { AgingReportTable } from '@/module/reports/presentation/components/aging/AgingReportTable';
import { AgingReconciliation } from '@/module/reports/presentation/components/aging/AgingReconciliation';
import classes from './AgingReportPage.module.css';

const menuId: Record<AgingKind, string> = {
  receivable: 'JP-GL-AR-AGING',
  payable: 'JP-GL-AP-AGING',
};

const jakartaToday = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
};

export default function AgingReportPage({ kind }: { kind: AgingKind }) {
  const { t, currentLanguage } = useTranslation('reports');
  const { can, isReady } = useMyGrants();
  const [searchParams] = useSearchParams();
  const allowed = !isReady || can(menuId[kind], 'read');
  const [asOf, setAsOf] = useState(() => {
    const requested = searchParams.get('asOf');
    return requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= jakartaToday()
      ? requested
      : jakartaToday();
  });
  const [groupBy, setGroupBy] = useState<AgingFilters['groupBy']>('party');
  const [search, setSearch] = useState('');
  const [querySearch] = useDebouncedValue(search, 300);
  const [expanded, setExpanded] = useState<string[]>([]);
  const printWindow = useRef<Window | null>(null);
  const filters: AgingFilters = {
    kind,
    asOf,
    groupBy,
    search: querySearch,
    ...(kind === 'receivable' ? { detail: 'summary' } : {}),
  };
  const reportQuery = useQuery({
    queryKey: ['aging-report', kind, asOf, groupBy, querySearch],
    queryFn: ({ signal }) => agingReportApi.getReport(filters, signal),
    enabled: allowed && Boolean(asOf) && asOf <= jakartaToday(),
    staleTime: 60_000,
  });
  const report = reportQuery.data;
  const fileMutation = useMutation({
    mutationFn: (type: 'pdf' | 'xlsx' | 'csv' | 'print') => agingReportApi.getFile(filters, type),
    onSuccess: ({ blob, filename }, type) => {
      if (type === 'print') {
        const url = URL.createObjectURL(blob);
        if (printWindow.current) {
          printWindow.current.location.href = url;
          printWindow.current = null;
        } else {
          saveBlob(blob, filename);
        }
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        saveBlob(blob, filename);
      }
    },
    onError: (error: Error) => {
      printWindow.current?.close();
      printWindow.current = null;
      notifications.show({ color: 'red', message: error.message });
    },
  });
  const prefix = `aging.${kind}`;
  const money = (value: number) => formatMoney(value, report?.precision ?? 2);
  const shortMoney = (value: number) => formatAgingCompactMoney(value, currentLanguage);
  const workbench = kind === 'receivable' ? routes.sales.receivables : routes.purchases.payables;
  const toggle = (id: string) =>
    setExpanded((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]
    );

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
            title={t(`${prefix}.title`)}
            description={t(`${prefix}.description`)}
            actions={
              <Group gap="xs">
                <Button
                  variant="default"
                  leftSection={<IconPrinter size={16} />}
                  disabled={!report || fileMutation.isPending}
                  onClick={() => {
                    printWindow.current = window.open('', '_blank');
                    if (printWindow.current) printWindow.current.opener = null;
                    fileMutation.mutate('print');
                  }}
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
                      loading={fileMutation.isPending}
                      disabled={!report || fileMutation.isPending}
                    >
                      {t('aging.export')}
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>{t('aging.chooseExportFormat')}</Menu.Label>
                    <Menu.Item
                      leftSection={<IconFileTypePdf size={16} />}
                      onClick={() => fileMutation.mutate('pdf')}
                    >
                      {t('aging.formatPdf')}
                    </Menu.Item>
                    <Menu.Item
                      leftSection={<IconFileSpreadsheet size={16} />}
                      onClick={() => fileMutation.mutate('xlsx')}
                    >
                      {t('aging.formatXlsx')}
                    </Menu.Item>
                    <Menu.Item
                      leftSection={<IconFileTypeCsv size={16} />}
                      onClick={() => fileMutation.mutate('csv')}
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
              <Box className={classes.filterGrid}>
                <DateInput
                  label={t('aging.asOf')}
                  value={asOf}
                  onChange={(value) => {
                    if (value) {
                      setAsOf(dayjs(value).format('YYYY-MM-DD'));
                      setExpanded([]);
                    }
                  }}
                  maxDate={new Date(`${jakartaToday()}T00:00:00`)}
                  valueFormat="DD/MM/YYYY"
                  dateParser={parseDayFirstDate}
                  className={classes.filter}
                />
                <Select
                  label={t('aging.groupBy')}
                  value={groupBy}
                  onChange={(value) => {
                    if (value) {
                      setGroupBy(value as AgingFilters['groupBy']);
                      setExpanded([]);
                    }
                  }}
                  data={[
                    {
                      value: 'party',
                      label: kind === 'receivable' ? t('aging.customer') : t('aging.vendor'),
                    },
                    { value: 'invoice', label: t('aging.invoice') },
                    ...(kind === 'receivable' ? [{ value: 'unit', label: t('aging.unit') }] : []),
                  ]}
                  allowDeselect={false}
                  className={classes.filter}
                />
                <TextInput
                  label={t('aging.search')}
                  placeholder={t('aging.searchPlaceholder')}
                  value={search}
                  maxLength={200}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                  leftSection={<IconSearch size={16} />}
                  className={classes.filter}
                />
                <Button
                  component={Link}
                  to={workbench}
                  variant="filled"
                  color="primary"
                  size="sm"
                  radius="md"
                  rightSection={<IconArrowRight size={16} />}
                  className={classes.workbenchLink}
                >
                  {t(`${prefix}.workbench`)}
                </Button>
              </Box>
            </Paper>
          )}

          {allowed && reportQuery.isPending && (
            <Stack gap="md">
              <Skeleton height={110} radius="lg" />
              <Skeleton height={400} radius="lg" />
            </Stack>
          )}
          {allowed && reportQuery.isError && (
            <Alert
              color="red"
              title={
                reportQuery.error instanceof ReportRequestError && reportQuery.error.status === 404
                  ? t('aging.notAvailable')
                  : t('aging.loadFailed')
              }
              icon={<IconAlertTriangle size={18} />}
            >
              <Group justify="space-between">
                <Text size="sm">{reportQuery.error.message}</Text>
                <Button
                  variant="light"
                  color="red"
                  leftSection={<IconRefresh size={16} />}
                  onClick={() => reportQuery.refetch()}
                >
                  {t('aging.retry')}
                </Button>
              </Group>
            </Alert>
          )}

          {report && allowed && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={0} className={classes.summary}>
                {[
                  [t(`${prefix}.total`), shortMoney(report.summary.total), ''],
                  [
                    t('aging.overdue'),
                    shortMoney(report.summary.overdue.amount),
                    t('aging.invoiceCount', { count: report.summary.overdue.count }),
                  ],
                  [
                    t('aging.over90'),
                    shortMoney(report.summary.over90.amount),
                    `${formatAgingPercent(report.summary.over90.percent, currentLanguage)} ${t('aging.ofTotal')}`,
                  ],
                  [
                    kind === 'receivable' ? t('aging.customer') : t('aging.vendor'),
                    String(report.summary.partyCount),
                    '',
                  ],
                ].map(([label, value, hint]) => (
                  <Box key={label} className={classes.summaryItem}>
                    <Text size="sm" c="dimmed">
                      {label}
                    </Text>
                    <Title order={3} className={classes.summaryValue}>
                      {value}
                    </Title>
                    {hint && (
                      <Text size="xs" c="dimmed">
                        {hint}
                      </Text>
                    )}
                  </Box>
                ))}
              </SimpleGrid>

              <AgingReportTable
                report={report}
                kind={kind}
                groupBy={groupBy}
                expanded={expanded}
                onToggle={toggle}
              />
              <Paper withBorder radius="lg" p={0}>
                <AgingReconciliation
                  report={report}
                  kind={kind}
                  canViewLedger={isReady && can('JP-GL', 'read')}
                  money={money}
                />
              </Paper>
              {report.futureInvoices && report.futureInvoices.count > 0 && (
                <Alert color="blue">
                  {t('aging.futureInvoices', {
                    count: report.futureInvoices.count,
                    amount: money(report.futureInvoices.amount),
                  })}
                </Alert>
              )}
              {report.outsideAging.length > 0 && (
                <Paper withBorder radius="lg" p="lg">
                  <Text fw={700} mb="sm">
                    {t('aging.outsideAging')}
                  </Text>
                  <Stack gap="xs">
                    {report.outsideAging.map((item) => (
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
                </Paper>
              )}
            </>
          )}
        </Stack>
      </Box>
    </AppShellLayout>
  );
}
