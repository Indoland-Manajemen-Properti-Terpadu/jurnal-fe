import { useMemo, useState } from 'react';
import { Button, Grid, Group, SegmentedControl, Box, Stack, Text, Alert } from '@mantine/core';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { routes } from '@/router/routes';
import {
  IconWallet,
  IconFileInvoice,
  IconClockExclamation,
  IconTrendingUp,
  IconInfoCircle,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import classes from '@/module/dashboard/presentation/components/dashboard.module.css';
import { DashboardHero } from '@/module/dashboard/presentation/components/DashboardHero';
import { ActivityFeed } from '@/module/dashboard/presentation/components/ActivityFeed';
import { AgingList } from '@/module/dashboard/presentation/components/AgingList';
import { BankAccountsList } from '@/module/dashboard/presentation/components/BankAccountsList';
import { CardHeader } from '@/module/dashboard/presentation/components/CardHeader';
import { BalancePosition } from '@/module/dashboard/presentation/components/BalancePosition';
import { GlassCard } from '@/module/dashboard/presentation/components/GlassCard';
import { ControlCenterCard } from '@/module/dashboard/presentation/components/ControlCenterCard';
import { KpiTile } from '@/module/dashboard/presentation/components/KpiTile';
import { RecentInvoices } from '@/module/dashboard/presentation/components/RecentInvoices';
import { SalesTrendChart } from '@/module/dashboard/presentation/components/SalesTrendChart';
import { TopDebtorsList } from '@/module/dashboard/presentation/components/TopDebtorsList';
import { formatDate, formatIDR } from '@/module/dashboard/presentation/components/dashboardFormat';
import {
  dashboardKeys,
  useAccountingPeriods,
  useBalanceSheetSummary,
  useJournalAuditLogs,
  usePendingChangesCount,
  useRecentSales,
} from '@/module/dashboard/presentation/hooks/useDashboardQueries';
import {
  getActivePeriod,
  getBankAccounts,
  getCashBalance,
  getCurrentLiabilities,
  getFinancialHealthSummary,
  getMonthlyTrend,
  getReceivableAging,
  getSalesKpis,
  getTopDebtors,
} from '@/module/dashboard/domain/dashboardMetrics';
import { InvoiceDrawer } from '../components/InvoiceDrawer';

function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { t, currentLanguage } = useTranslation('dashboard');

  const [receivableTab, setReceivableTab] = useState<'debtors' | 'invoices'>('debtors');

  const balanceQ = useBalanceSheetSummary();
  const salesQ = useRecentSales();
  const pendingQ = usePendingChangesCount();
  const periodsQ = useAccountingPeriods();
  const auditQ = useJournalAuditLogs();

  const sales = useMemo(() => salesQ.data?.items ?? [], [salesQ.data]);
  const kpi = useMemo(() => getSalesKpis(sales), [sales]);
  const trend = useMemo(
    () => getMonthlyTrend(sales, 6, new Date(), currentLanguage),
    [sales, currentLanguage]
  );

  const aging = useMemo(
    () =>
      getReceivableAging(sales, new Date(), {
        current: t('agingBucketCurrent'),
        d1_30: t('agingBucket1_30'),
        d31_60: t('agingBucket31_60'),
        d60Plus: t('agingBucket60Plus'),
      }),
    [sales, currentLanguage]
  );

  const cash = getCashBalance(balanceQ.data);
  const activePeriod = getActivePeriod(periodsQ.data ?? []);
  const bs = balanceQ.data;
  const health = useMemo(() => getFinancialHealthSummary(bs, cash), [bs, cash]);

  const bankAccounts = useMemo(() => getBankAccounts(balanceQ.data), [balanceQ.data]);
  const topDebtors = useMemo(
    () => getTopDebtors(sales, new Date(), 5, t('generalCustomer')),
    [sales, currentLanguage]
  );

  const recentSales = useMemo(
    () =>
      [...sales]
        .sort(
          (a, b) =>
            new Date(b.transactionDate ?? 0).getTime() - new Date(a.transactionDate ?? 0).getTime()
        )
        .slice(0, 8),
    [sales]
  );

  const isFetching = [balanceQ, salesQ, pendingQ, periodsQ, auditQ].some((q) => q.isFetching);

  const [queue, setQueue] = useState<'overdue' | 'drafts' | 'open' | 'thisMonth' | null>(null);
  const [customer, setCustomer] = useState<string>();
  const queueTitles = {
    overdue: t('kpiOverdueLabel'),
    drafts: t('ctrlDraftInvoices'),
    open: t('kpiReceivableLabel'),
    thisMonth: t('kpiRevenueLabel'),
  };
  const invoices = queue
    ? kpi[queue].filter(
        (item) => !customer || (item.customerName || t('generalCustomer')) === customer
      )
    : [];
  if (queue === 'overdue' || queue === 'open') {
    invoices.sort((a, b) => (a.dueDate || 'z').localeCompare(b.dueDate || 'z'));
  }
  const openQueue = (key: NonNullable<typeof queue>, name?: string) => {
    setCustomer(name);
    setQueue(key);
  };
  const totalSales = salesQ.data?.total ?? sales.length;
  const scope =
    totalSales > sales.length
      ? t('salesScopeLimited', {
          count: sales.length,
          total: totalSales.toLocaleString(currentLanguage === 'id' ? 'id-ID' : 'en-US'),
        })
      : t('salesScope', { count: sales.length });
  const unavailable = balanceQ.isError || !bs;
  const openInvoice = (id: string) => navigate(routes.sales.detail.replace(':id', id));

  return (
    <AppShellLayout withFooter>
      <Stack className={classes.stage} gap="md">
        <DashboardHero
          period={periodsQ.isError || periodsQ.isLoading ? '—' : activePeriod?.name}
          isRefreshing={isFetching}
          onRefresh={() => queryClient.invalidateQueries({ queryKey: dashboardKeys.all })}
          onCreateJournal={() => navigate(routes.journalEntries.add)}
        />

        {[balanceQ, salesQ, pendingQ, periodsQ, auditQ].some((q) => q.isError) && (
          <Alert color="orange" title={t('dataErrorTitle')}>
            {t('dataErrorDescription')}
          </Alert>
        )}

        <Box className={classes.kpiStrip}>
          <KpiTile
            icon={IconWallet}
            label={t('kpiCashLabel')}
            value={unavailable ? '—' : formatIDR(cash)}
            loading={balanceQ.isLoading}
            hint={!unavailable && t('kpiCashHint', { count: bankAccounts.length })}
            onClick={() => navigate(routes.bankCash.main)}
          />
          <KpiTile
            icon={IconFileInvoice}
            label={queueTitles.open}
            value={salesQ.isError ? '—' : formatIDR(kpi.outstanding)}
            loading={salesQ.isLoading}
            hint={!salesQ.isError && t('kpiReceivableHint', { count: kpi.openCount })}
            onClick={() => openQueue('open')}
          />
          <KpiTile
            icon={IconClockExclamation}
            label={queueTitles.overdue}
            value={salesQ.isError ? '—' : formatIDR(kpi.overdueAmount)}
            loading={salesQ.isLoading}
            hint={
              !salesQ.isError &&
              (kpi.overdueCount
                ? t('overdueSummary', {
                    count: kpi.overdueCount,
                    rate: Math.round((kpi.overdueAmount / kpi.outstanding) * 100),
                  })
                : t('kpiOverdueHintClear'))
            }
            onClick={() => openQueue('overdue')}
          />
          <KpiTile
            icon={IconTrendingUp}
            label={queueTitles.thisMonth}
            value={salesQ.isError ? '—' : formatIDR(kpi.monthRevenue)}
            loading={salesQ.isLoading}
            hint={!salesQ.isError && t('netHint', { count: kpi.monthCount })}
            onClick={() => openQueue('thisMonth')}
          />
        </Box>
        {salesQ.isSuccess && (
          <Group gap={6} wrap="nowrap" className={classes.scopeNote}>
            <IconInfoCircle size={15} />
            <Text size="xs">{scope}</Text>
          </Group>
        )}
        <InvoiceDrawer
          key={JSON.stringify([queue, customer])}
          opened={!!queue}
          title={customer || (queue ? queueTitles[queue] : '')}
          onClose={() => setQueue(null)}
          scope={scope}
          error={salesQ.isError}
          items={invoices}
          mode={
            queue === 'overdue' || queue === 'open'
              ? 'remaining'
              : queue === 'thisMonth'
                ? 'net'
                : 'total'
          }
          onOpen={(item) => openInvoice(item.id)}
          onViewSales={() => navigate(routes.sales.main)}
        />

        <Grid gutter="md">
          <Grid.Col span={{ base: 12, md: 8 }}>
            <GlassCard h="100%">
              <SalesTrendChart data={trend} loading={salesQ.isLoading} error={salesQ.isError} />
            </GlassCard>
          </Grid.Col>

          <ControlCenterCard
            pendingCount={pendingQ.data ?? 0}
            pendingLoading={pendingQ.isLoading}
            pendingError={pendingQ.isError}
            draftError={salesQ.isError}
            draftCount={kpi.draftCount}
            draftLoading={salesQ.isLoading}
            overdueCount={kpi.overdueCount}
            onOverdue={() => openQueue('overdue')}
            onDrafts={() => openQueue('drafts')}
          />
        </Grid>

        <Grid gutter="md">
          <Grid.Col span={{ base: 12, md: 8 }}>
            <GlassCard h="100%">
              <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
                <SegmentedControl
                  size="xs"
                  radius="md"
                  value={receivableTab}
                  onChange={(v) => setReceivableTab(v as 'debtors' | 'invoices')}
                  data={[
                    { label: t('tabTopDebtors'), value: 'debtors' },
                    { label: t('tabRecentInvoices'), value: 'invoices' },
                  ]}
                />
                <Button variant="subtle" size="xs" onClick={() => navigate(routes.sales.main)}>
                  {t('btnViewAllSales')}
                </Button>
              </Group>

              {salesQ.isError ? (
                <Text size="sm" c="dimmed">
                  {t('dataErrorDescription')}
                </Text>
              ) : receivableTab === 'debtors' ? (
                <TopDebtorsList
                  debtors={topDebtors}
                  loading={salesQ.isLoading}
                  onOpenDebtor={(d) => openQueue('open', d.customerName)}
                />
              ) : (
                <RecentInvoices
                  items={recentSales}
                  loading={salesQ.isLoading}
                  onOpen={(s) => navigate(routes.sales.detail.replace(':id', s.id))}
                />
              )}
            </GlassCard>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 4 }}>
            <GlassCard h="100%">
              <CardHeader title={t('agingTitle')} />
              {salesQ.isError ? (
                <Text size="sm" c="dimmed">
                  {t('dataErrorDescription')}
                </Text>
              ) : (
                <AgingList buckets={aging} loading={salesQ.isLoading} />
              )}
            </GlassCard>
          </Grid.Col>
        </Grid>

        <Grid gutter="md">
          <Grid.Col span={{ base: 12, lg: 6 }}>
            <GlassCard h="100%">
              <CardHeader
                title={t('bankTitle')}
                subtitle={t('positiveShare')}
                right={
                  <Button
                    variant="subtle"
                    color="primary"
                    size="xs"
                    radius="md"
                    onClick={() => navigate(routes.bankCash.main)}
                  >
                    {t('btnManageCash')}
                  </Button>
                }
              />
              {balanceQ.isError ? (
                <Text size="sm" c="dimmed">
                  {t('dataErrorDescription')}
                </Text>
              ) : (
                <BankAccountsList
                  accounts={bankAccounts}
                  loading={balanceQ.isLoading}
                  onOpenAccount={(account) =>
                    navigate(
                      account.accountId
                        ? routes.accountLedger.cashBank.replace(':idAccount', account.accountId)
                        : routes.bankCash.main
                    )
                  }
                />
              )}
            </GlassCard>
          </Grid.Col>
          <Grid.Col span={{ base: 12, lg: 6 }}>
            <GlassCard h="100%">
              <CardHeader
                title={t('compositionTitle')}
                subtitle={
                  bs
                    ? t('compositionSubtitleWithDate', {
                        date: formatDate(bs.endDate, currentLanguage),
                      })
                    : t('compositionSubtitleDefault')
                }
                right={
                  <Button
                    variant="subtle"
                    color="primary"
                    size="xs"
                    radius="md"
                    onClick={() => navigate(routes.reports.balanceSheet)}
                  >
                    {t('btnViewBalanceSheet')}
                  </Button>
                }
              />
              <BalancePosition
                hasData={Boolean(bs) && !balanceQ.isError}
                loading={balanceQ.isLoading}
                isBalanced={health.isBalanced}
                assets={health.totalAssets}
                liabilities={health.totalLiabilities}
                equity={health.totalEquity}
                liabilityRatio={health.liabilityRatio}
                equityRatio={health.equityRatio}
                workingCapital={health.netWorkingCapital}
                currentAssets={bs?.totalCurrentAssets}
                currentLiabilities={getCurrentLiabilities(bs)}
              />
            </GlassCard>
          </Grid.Col>
        </Grid>

        <Grid gutter="md">
          <Grid.Col span={12}>
            <GlassCard h="100%">
              <CardHeader
                title={t('activityTitle')}
                right={
                  <Button
                    size="xs"
                    variant="subtle"
                    onClick={() => navigate(routes.journalEntries.main)}
                  >
                    {t('viewJournal')}
                  </Button>
                }
              />
              {auditQ.isError ? (
                <Text size="sm" c="dimmed">
                  {t('dataErrorDescription')}
                </Text>
              ) : (
                <ActivityFeed
                  items={auditQ.data ?? []}
                  loading={auditQ.isLoading}
                  onOpen={(a) =>
                    a.journalId &&
                    navigate(routes.journalEntries.detail.replace(':idTransaction', a.journalId))
                  }
                />
              )}
            </GlassCard>
          </Grid.Col>
        </Grid>
      </Stack>
    </AppShellLayout>
  );
}

export default DashboardPage;
