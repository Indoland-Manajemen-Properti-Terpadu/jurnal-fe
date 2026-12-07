import { useMemo, useState } from 'react';
import {
  ActionIcon,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconDownload,
  IconReportAnalytics,
  IconRefresh,
  IconSearch,
  IconX,
} from '@tabler/icons-react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import {
  filterPayableInvoices,
  filterPayablesRows,
  isDueWithinSevenDays,
  paginate,
  type PayablesAgeFilter,
} from '@/module/purchases/domain/payablesReport';
import { downloadPayablesExcel } from '@/module/purchases/infrastructure/purchaseApi';
import { saveBlob } from '@/module/purchases/presentation/components/shared/saveBlob';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { PayableBillsTable } from '@/module/purchases/presentation/components/reports/PayableBillsTable';
import { PayablesAgingBreakdown } from '@/module/purchases/presentation/components/reports/PayablesAgingBreakdown';
import { PayablesKpis } from '@/module/purchases/presentation/components/reports/PayablesKpis';
import { PayablesReconciliationCard } from '@/module/purchases/presentation/components/reports/PayablesReconciliationCard';
import { PayablesRetentionTable } from '@/module/purchases/presentation/components/reports/PayablesRetentionTable';
import { PayablesTable } from '@/module/purchases/presentation/components/reports/PayablesTable';
import { usePayablesReport } from '@/module/purchases/presentation/components/reports/usePayablesReport';
import { SupplierSelect } from '@/module/purchases/presentation/components/shared/LookupSelects';
import { PageFrame } from '@/module/purchases/presentation/components/shared/PageFrame';
import { formatDay, todayIso } from '@/module/purchases/presentation/components/shared/format';
import { useBillsById } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { useRetentionReport } from '@/module/purchases/presentation/hooks/useRetention';
import { routes } from '@/router/routes';

const PAGE_SIZE = 10;

export default function PayablesReportPage() {
  const { t, currentLanguage } = useTranslation('purchases');
  const { can, isLoading: accessLoading } = usePurchaseAccess();
  const [asOf] = useState(todayIso);
  const [searchParams, setSearchParams] = useSearchParams();
  const vendor = searchParams.get('vendor');
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState('');
  const [activeAge, setActiveAge] = useState<PayablesAgeFilter>('all');
  const [activeTab, setActiveTab] = useState<'payables' | 'retention'>('payables');
  const [vendorPage, setVendorPage] = useState(1);
  const [invoicePage, setInvoicePage] = useState(1);
  const [retentionPage, setRetentionPage] = useState(1);
  const allowed = can(PURCHASE_MENU.reports, 'read');
  const canReadBills = can(PURCHASE_MENU.documents, 'read');
  const canReadOrders = can(PURCHASE_MENU.documents, 'read');
  const report = usePayablesReport({ asOf, vendor: vendor ?? undefined }, allowed);
  const retention = useRetentionReport(allowed);

  const dueSoonVendorIds = useMemo(() => {
    const ids = new Set<string>();
    report.data?.invoices?.forEach((invoice) => {
      if (invoice.vendorId && isDueWithinSevenDays(invoice, asOf)) {
        ids.add(invoice.vendorId);
      }
    });
    return ids;
  }, [asOf, report.data?.invoices]);
  const filteredVendors = useMemo(
    () => filterPayablesRows(report.data?.rows ?? [], search, activeAge, dueSoonVendorIds),
    [activeAge, dueSoonVendorIds, report.data?.rows, search]
  );
  const vendorsPage = useMemo(
    () => paginate(filteredVendors, vendorPage, PAGE_SIZE),
    [filteredVendors, vendorPage]
  );
  const filteredInvoices = useMemo(
    () => filterPayableInvoices(report.data?.invoices ?? [], search, activeAge, asOf),
    [activeAge, asOf, report.data?.invoices, search]
  );
  const invoicesPage = useMemo(
    () => paginate(filteredInvoices, invoicePage, PAGE_SIZE),
    [filteredInvoices, invoicePage]
  );
  const billDetails = useBillsById(
    invoicesPage.items.map((invoice) => invoice.id),
    allowed && canReadBills && activeTab === 'payables'
  );
  const filteredRetention = useMemo(
    () =>
      (retention.data?.rows ?? []).filter((row) => {
        const needle = search.trim().toLocaleLowerCase();
        return (
          !needle ||
          row.number.toLocaleLowerCase().includes(needle) ||
          row.vendorName.toLocaleLowerCase().includes(needle)
        );
      }),
    [retention.data?.rows, search]
  );
  const retentionRowsPage = useMemo(
    () => paginate(filteredRetention, retentionPage, PAGE_SIZE),
    [filteredRetention, retentionPage]
  );
  const hasFilters = Boolean(search.trim() || vendor || activeAge !== 'all');

  const resetPages = () => {
    setVendorPage(1);
    setInvoicePage(1);
    setRetentionPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setActiveAge('all');
    setSearchParams({});
    resetPages();
  };

  if (accessLoading) {
    return <StateFrame kind="loading" />;
  }
  if (!allowed) {
    return <StateFrame kind="noAccess" backTo={routes.purchases.main} />;
  }

  const exportExcel = async () => {
    setExporting(true);
    try {
      saveBlob(
        await downloadPayablesExcel({ asOf, vendor: vendor ?? undefined }),
        `hutang-per-vendor-${asOf}.xlsx`
      );
    } catch {
      notifications.show({ color: 'orange', message: t('reports.exportFailed') });
    } finally {
      setExporting(false);
    }
  };

  const retryReport = () => report.refetch();

  return (
    <PageFrame
      icon={IconReportAnalytics}
      title={t('reports.title')}
      description={t('reports.subtitleAsOf', { date: formatDay(asOf, currentLanguage) })}
      backTo={routes.purchases.main}
      backLabel={t('reports.backToHub')}
      backOutside
      actions={
        <Group gap="sm">
          <Tooltip label={t('reports.refresh')}>
            <ActionIcon
              variant="default"
              size="lg"
              radius="md"
              aria-label={t('reports.refresh')}
              loading={report.isFetching}
              onClick={retryReport}
            >
              <IconRefresh size={18} />
            </ActionIcon>
          </Tooltip>
          <Button
            variant="default"
            radius="md"
            leftSection={<IconDownload size={16} />}
            loading={exporting}
            onClick={exportExcel}
          >
            {t('reports.export')}
          </Button>
        </Group>
      }
    >
      <Stack gap="lg">
        {report.data && (
          <PayablesKpis
            data={report.data}
            asOf={asOf}
            retentionTotal={retention.data?.total}
            retentionCount={retention.data?.count}
            retentionLoading={retention.isLoading}
            activeAge={activeAge}
            onAgeChange={(age) => {
              setActiveAge(age);
              resetPages();
            }}
            onOpenRetention={() => setActiveTab('retention')}
          />
        )}

        <Tabs
          value={activeTab}
          onChange={(value) => setActiveTab(value === 'retention' ? 'retention' : 'payables')}
          keepMounted={false}
        >
          <Tabs.List mb="md" aria-label={t('reports.title')}>
            <Tabs.Tab value="payables">{t('reports.tabs.payables')}</Tabs.Tab>
            <Tabs.Tab value="retention">{t('reports.tabs.retention')}</Tabs.Tab>
          </Tabs.List>

          <Group align="flex-end" justify="space-between" wrap="wrap" mb="md">
            <Group align="flex-end" grow>
              <TextInput
                label={t('reports.search')}
                placeholder={t('reports.searchPlaceholder')}
                leftSection={<IconSearch size={16} />}
                value={search}
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  resetPages();
                }}
                w={{ base: '100%', sm: 320 }}
              />
              {activeTab === 'payables' && (
                <SupplierSelect
                  clearable
                  label={t('reports.vendor')}
                  placeholder={t('reports.allVendors')}
                  value={vendor}
                  onChange={(id) => {
                    setSearchParams(id ? { vendor: id } : {});
                    resetPages();
                  }}
                  w={{ base: '100%', sm: 280 }}
                />
              )}
            </Group>
            {hasFilters && (
              <Button
                variant="subtle"
                leftSection={<IconX size={16} />}
                onClick={clearFilters}
                mb={2}
              >
                {t('reports.clearFilters')}
              </Button>
            )}
          </Group>

          <Tabs.Panel value="payables">
            <Stack gap="lg">
              {report.data && (
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                  <PayablesAgingBreakdown
                    totals={report.data.totals}
                    precision={report.data.precision}
                    activeAge={activeAge}
                    onSelect={(age) => {
                      setActiveAge(age);
                      resetPages();
                    }}
                  />
                  {!vendor && (
                    <PayablesReconciliationCard
                      asOf={asOf}
                      payablesTotal={report.data.totals.totalRemaining}
                      precision={report.data.precision}
                    />
                  )}
                </SimpleGrid>
              )}

              <Paper withBorder radius="lg" p="md" bg="white">
                <Stack gap="md">
                  <Text fw={700}>{t('reports.perVendor')}</Text>
                  <PayablesTable
                    data={report.data}
                    rows={vendorsPage.items}
                    isLoading={report.isLoading}
                    isError={report.isError}
                    onRetry={retryReport}
                    page={vendorsPage.page}
                    pageCount={vendorsPage.pageCount}
                    total={vendorsPage.total}
                    onPageChange={setVendorPage}
                    onSelectVendor={(id) => {
                      setSearchParams({ vendor: id });
                      resetPages();
                    }}
                    isFiltered={hasFilters}
                  />
                </Stack>
              </Paper>

              <Paper withBorder radius="lg" p="md" bg="white">
                <Stack gap="md">
                  <Text fw={700}>{t('reports.billDetail')}</Text>
                  <Text size="xs" c="dimmed">
                    {t('reports.detailScope')}
                  </Text>
                  <PayableBillsTable
                    data={report.data}
                    invoices={report.data?.invoices ? invoicesPage.items : undefined}
                    bills={billDetails.items}
                    isLoading={report.isLoading}
                    isError={report.isError}
                    detailError={billDetails.isError}
                    detailLoading={billDetails.isLoading}
                    canReadBills={canReadBills}
                    onRetry={() => Promise.all([retryReport(), billDetails.refetch()])}
                    page={invoicesPage.page}
                    pageCount={invoicesPage.pageCount}
                    total={invoicesPage.total}
                    onPageChange={setInvoicePage}
                    isFiltered={hasFilters}
                  />
                </Stack>
              </Paper>
            </Stack>
          </Tabs.Panel>

          <Tabs.Panel value="retention">
            <Paper withBorder radius="lg" p="md" bg="white">
              <Stack gap="md">
                <Text fw={700}>{t('reports.tabs.retention')}</Text>
                <PayablesRetentionTable
                  rows={retentionRowsPage.items}
                  isLoading={retention.isLoading}
                  isError={retention.isError}
                  onRetry={() => retention.refetch()}
                  canReadOrders={canReadOrders}
                  page={retentionRowsPage.page}
                  pageCount={retentionRowsPage.pageCount}
                  total={retentionRowsPage.total}
                  onPageChange={setRetentionPage}
                  isFiltered={Boolean(search.trim())}
                />
              </Stack>
            </Paper>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </PageFrame>
  );
}
