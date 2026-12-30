import { useMemo, useState } from 'react';
import { Alert, Stack, Text } from '@mantine/core';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { useTranslation } from '@/i18n';
import { emptySidebarBadgeCounts, useApprovalBadgeCounts } from '@/module/approval-badges';
import {
  getActivePeriod,
  getBankAccounts,
  getCashBalance,
  getCurrentLiabilities,
  getFinancialHealthSummary,
  getSalesKpis,
} from '@/module/dashboard/domain/dashboardMetrics';
import { toAgingBuckets, type PartyBalance } from '@/module/dashboard/domain/partyBalances';
import { getWorkItems } from '@/module/dashboard/domain/workItems';
import { AgingList } from '@/module/dashboard/presentation/components/AgingList';
import { BalancePosition } from '@/module/dashboard/presentation/components/BalancePosition';
import { BankAccountsList } from '@/module/dashboard/presentation/components/BankAccountsList';
import { CardHeader } from '@/module/dashboard/presentation/components/CardHeader';
import { CardLink } from '@/module/dashboard/presentation/components/CardLink';
import { CardRow } from '@/module/dashboard/presentation/components/CardRow';
import { CollectionCard } from '@/module/dashboard/presentation/components/CollectionCard';
import {
  ControlCenterCard,
  type WorkRow,
} from '@/module/dashboard/presentation/components/ControlCenterCard';
import classes from '@/module/dashboard/presentation/components/dashboard.module.css';
import {
  formatCount,
  formatDate,
} from '@/module/dashboard/presentation/components/dashboardFormat';
import { DashboardHero } from '@/module/dashboard/presentation/components/DashboardHero';
import { DashboardKpis } from '@/module/dashboard/presentation/components/DashboardKpis';
import { GlassCard } from '@/module/dashboard/presentation/components/GlassCard';
import { InvoiceDrawer } from '@/module/dashboard/presentation/components/InvoiceDrawer';
import { PayablesCard } from '@/module/dashboard/presentation/components/PayablesCard';
import { ProfitCard } from '@/module/dashboard/presentation/components/ProfitCard';
import { SalesTrendChart } from '@/module/dashboard/presentation/components/SalesTrendChart';
import {
  useCustomerInvoices,
  useDashboardRights,
  useDraftInvoiceCount,
  useInvoiceTrend,
  useMonthProfit,
  usePayables,
  useReceivables,
  useTopDebtors,
} from '@/module/dashboard/presentation/hooks/useBalanceQueries';
import {
  dashboardKeys,
  useAccountingPeriods,
  useBalanceSheetSummary,
  useMonthSales,
  useRecentSales,
} from '@/module/dashboard/presentation/hooks/useDashboardQueries';
import { routes } from '@/router/routes';

type Drawer = { kind: 'month' } | { kind: 'customer'; party: PartyBalance };

function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, currentLanguage } = useTranslation('dashboard');
  const [drawer, setDrawer] = useState<Drawer | null>(null);

  const rights = useDashboardRights();
  const readInvoices = rights.settled && rights.invoices;
  const readReceivables = rights.settled && rights.receivables;

  const balanceQ = useBalanceSheetSummary();
  const periodsQ = useAccountingPeriods();
  const workQ = useApprovalBadgeCounts();
  const recentQ = useRecentSales(readInvoices);
  const monthQ = useMonthSales(readInvoices);
  const trendQ = useInvoiceTrend(currentLanguage, readInvoices);
  const draftsQ = useDraftInvoiceCount(readInvoices);
  const receivablesQ = useReceivables(readReceivables);
  const debtorsQ = useTopDebtors(readReceivables);
  const payablesQ = usePayables(rights.settled && rights.payables);
  const profitQ = useMonthProfit(
    currentLanguage,
    t('dataErrorTitle'),
    rights.settled && rights.profitLoss
  );
  const customer = drawer?.kind === 'customer' ? drawer.party : undefined;
  const customerQ = useCustomerInvoices(customer?.id);

  const queries = [
    balanceQ,
    periodsQ,
    workQ,
    recentQ,
    monthQ,
    trendQ,
    draftsQ,
    receivablesQ,
    debtorsQ,
    payablesQ,
    profitQ,
  ];

  const bs = balanceQ.data;
  const cash = getCashBalance(bs);
  const health = useMemo(() => getFinancialHealthSummary(bs, cash), [bs, cash]);
  const bankAccounts = useMemo(() => getBankAccounts(bs), [bs]);
  const month = useMemo(() => getSalesKpis(monthQ.data ?? []), [monthQ.data]);
  const recentSales = useMemo(
    () =>
      [...(recentQ.data?.items ?? [])]
        .sort(
          (a, b) =>
            new Date(b.transactionDate ?? 0).getTime() - new Date(a.transactionDate ?? 0).getTime()
        )
        .slice(0, 5),
    [recentQ.data]
  );

  const drafts = draftsQ.data ?? 0;
  const work: WorkRow[] = [
    ...getWorkItems(workQ.data ?? emptySidebarBadgeCounts),
    ...(drafts > 0
      ? [{ key: 'drafts' as const, count: drafts, path: `${routes.sales.main}?tab=draft` }]
      : []),
  ];

  const drawerItems = customer ? (customerQ.data?.items ?? []) : month.thisMonth;
  const drawerTotal = customer ? (customerQ.data?.total ?? 0) : drawerItems.length;
  const number = (value: number) => formatCount(value, currentLanguage);
  const errorText = (
    <Text size="sm" c="dimmed">
      {t('dataErrorDescription')}
    </Text>
  );
  const refresh = () =>
    Promise.all([queryClient.invalidateQueries({ queryKey: dashboardKeys.all }), workQ.refetch()]);

  return (
    <AppShellLayout withFooter>
      <Stack className={classes.stage} gap="md">
        <DashboardHero
          period={
            periodsQ.isError || periodsQ.isLoading
              ? '—'
              : getActivePeriod(periodsQ.data ?? [])?.name
          }
          isRefreshing={queries.some((query) => query.isFetching)}
          onRefresh={refresh}
          onCreateJournal={() => navigate(routes.journalEntries.add)}
        />

        {queries.some((query) => query.isError) && (
          <Alert color="orange" title={t('dataErrorTitle')}>
            {t('dataErrorDescription')}
          </Alert>
        )}

        <DashboardKpis
          cash={{
            data:
              bs && !balanceQ.isError ? { amount: cash, accounts: bankAccounts.length } : undefined,
            loading: balanceQ.isLoading,
          }}
          receivables={
            rights.receivables
              ? {
                  data: receivablesQ.isError ? undefined : receivablesQ.data,
                  loading: receivablesQ.isPending,
                }
              : undefined
          }
          monthSales={
            rights.invoices
              ? {
                  data: monthQ.isSuccess
                    ? { amount: month.monthRevenue, count: month.monthCount }
                    : undefined,
                  loading: monthQ.isPending,
                }
              : undefined
          }
          onOpenMonth={() => setDrawer({ kind: 'month' })}
        />

        <InvoiceDrawer
          key={customer?.id ?? drawer?.kind}
          opened={Boolean(drawer)}
          title={customer ? customer.name || t('generalCustomer') : t('kpiRevenueLabel')}
          onClose={() => setDrawer(null)}
          scope={
            drawerTotal > drawerItems.length
              ? t('drawerScopeLimited', {
                  count: number(drawerItems.length),
                  total: number(drawerTotal),
                })
              : t('drawerScope', { count: number(drawerTotal) })
          }
          error={customer ? customerQ.isError : monthQ.isError}
          loading={customer ? customerQ.isLoading : monthQ.isPending}
          items={drawerItems}
          mode={customer ? 'remaining' : 'net'}
          onOpen={(item) => navigate(routes.sales.detail.replace(':id', item.id))}
          onViewSales={() => navigate(routes.sales.main)}
        />

        <CardRow
          main={
            rights.invoices && (
              <GlassCard h="100%">
                <SalesTrendChart
                  data={trendQ.data ?? []}
                  loading={trendQ.isPending}
                  error={trendQ.isError}
                />
              </GlassCard>
            )
          }
          side={
            <ControlCenterCard
              items={work}
              loading={workQ.isPlaceholderData || workQ.isPending}
              error={workQ.isError}
              onOpen={(path) => navigate(path)}
            />
          }
        />

        <CardRow
          main={
            (rights.receivables || rights.invoices) && (
              <CollectionCard
                debtors={
                  rights.receivables
                    ? {
                        items: debtorsQ.data ?? [],
                        loading: debtorsQ.isPending,
                        error: debtorsQ.isError,
                      }
                    : undefined
                }
                invoices={
                  rights.invoices
                    ? { items: recentSales, loading: recentQ.isPending, error: recentQ.isError }
                    : undefined
                }
                onOpenDebtor={(party) => setDrawer({ kind: 'customer', party })}
              />
            )
          }
          side={
            rights.receivables && (
              <GlassCard h="100%">
                <CardHeader title={t('agingTitle')} />
                {receivablesQ.isError ? (
                  errorText
                ) : (
                  <AgingList
                    loading={!receivablesQ.data}
                    buckets={
                      receivablesQ.data
                        ? toAgingBuckets(receivablesQ.data.aging, {
                            current: t('agingBucketCurrent'),
                            days1to30: t('agingBucket1_30'),
                            days31to60: t('agingBucket31_60'),
                            over60: t('agingBucket60Plus'),
                          })
                        : []
                    }
                  />
                )}
              </GlassCard>
            )
          }
        />

        <CardRow
          main={
            rights.payables && (
              <PayablesCard
                data={payablesQ.isError ? undefined : payablesQ.data}
                loading={payablesQ.isPending}
              />
            )
          }
          side={
            rights.profitLoss && (
              <ProfitCard
                data={profitQ.isError ? undefined : profitQ.data}
                loading={profitQ.isPending}
              />
            )
          }
        />

        <CardRow
          main={
            <GlassCard h="100%">
              <CardHeader
                title={t('bankTitle')}
                subtitle={t('positiveShare')}
                right={
                  <CardLink
                    label={t('btnManageCash')}
                    onClick={() => navigate(routes.bankCash.main)}
                  />
                }
              />
              {balanceQ.isError ? (
                errorText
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
          }
          side={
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
                  <CardLink
                    label={t('btnViewBalanceSheet')}
                    onClick={() => navigate(routes.reports.balanceSheet)}
                  />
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
          }
        />
      </Stack>
    </AppShellLayout>
  );
}

export default DashboardPage;
