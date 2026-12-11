import { useMemo, useState } from 'react';
import { Button, Group, Paper, Select, Stack, Tabs, TextInput, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconBuildingStore,
  IconDownload,
  IconFileInvoice,
  IconLock,
  IconReportAnalytics,
  IconSearch,
  IconX,
} from '@tabler/icons-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { PayablesRetentionTable } from '@/module/purchases/presentation/components/reports/PayablesRetentionTable';
import { RetentionFilters } from '@/module/purchases/presentation/components/reports/RetentionFilters';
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
  const { t: reportT } = useTranslation('reports');
  const navigate = useNavigate();
  const { can, isLoading: accessLoading } = usePurchaseAccess();
  const [asOf] = useState(todayIso);
  const [searchParams, setSearchParams] = useSearchParams();
  const vendor = searchParams.get('vendor');
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState('');
  const [activeAge, setActiveAge] = useState<PayablesAgeFilter>('all');
  const [activeTab, setActiveTab] = useState<'payables' | 'retention'>('payables');
  const [tableView, setTableView] = useState<'vendor' | 'invoice'>('vendor');
  const [vendorPage, setVendorPage] = useState(1);
  const [invoicePage, setInvoicePage] = useState(1);
  const [retentionPage, setRetentionPage] = useState(1);
  const [retentionVendor, setRetentionVendor] = useState<string | null>(null);
  const [retentionStatus, setRetentionStatus] = useState<string | null>(null);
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
  const matchingInvoiceVendorIds = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return new Set(
      (report.data?.invoices ?? [])
        .filter(
          (invoice) =>
            needle &&
            (invoice.transactionNumber.toLocaleLowerCase().includes(needle) ||
              invoice.vendorInvoiceNumber.toLocaleLowerCase().includes(needle))
        )
        .map((invoice) => invoice.vendorId)
        .filter((id): id is string => Boolean(id))
    );
  }, [report.data?.invoices, search]);
  const filteredVendors = useMemo(
    () =>
      filterPayablesRows(
        report.data?.rows ?? [],
        search,
        activeAge,
        dueSoonVendorIds,
        matchingInvoiceVendorIds
      ),
    [activeAge, dueSoonVendorIds, matchingInvoiceVendorIds, report.data?.rows, search]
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
    allowed && canReadBills && activeTab === 'payables' && tableView === 'invoice'
  );
  const filteredRetention = useMemo(
    () =>
      (retention.data?.rows ?? []).filter((row) => {
        const needle = search.trim().toLocaleLowerCase();
        return (
          (!needle ||
            row.number.toLocaleLowerCase().includes(needle) ||
            row.vendorName.toLocaleLowerCase().includes(needle)) &&
          (!retentionVendor || row.vendorName === retentionVendor) &&
          (!retentionStatus || (row.stateLabel || row.state) === retentionStatus)
        );
      }),
    [retention.data?.rows, retentionStatus, retentionVendor, search]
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
  const viewTabs = (
    <Tabs
      value={activeTab === 'retention' ? 'retention' : tableView}
      onChange={(value) => {
        if (value === 'retention') {
          setActiveTab('retention');
        } else {
          setActiveTab('payables');
          setTableView(value === 'invoice' ? 'invoice' : 'vendor');
        }
      }}
      color="primary"
      variant="pills"
      radius="md"
    >
      <Tabs.List px="md" py="sm" aria-label={t('reports.tableView')}>
        <Tabs.Tab value="vendor" leftSection={<IconBuildingStore size={16} />}>
          {t('reports.perVendorCount', { count: filteredVendors.length })}
        </Tabs.Tab>
        <Tabs.Tab value="invoice" leftSection={<IconFileInvoice size={16} />}>
          {t('reports.perInvoiceCount', {
            count: report.data?.invoices
              ? filteredInvoices.length
              : (report.data?.totals.billCount ?? 0),
          })}
        </Tabs.Tab>
        <Tabs.Tab value="retention" leftSection={<IconLock size={16} />}>
          {t('reports.retentionTabCount', { count: retention.data?.rows.length ?? 0 })}
        </Tabs.Tab>
      </Tabs.List>
    </Tabs>
  );

  return (
    <PageFrame
      icon={IconReportAnalytics}
      title={t('reports.title')}
      description={t('reports.subtitleAsOf', { date: formatDay(asOf, currentLanguage) })}
      actions={
        <Group gap="xs">
          <Button
            variant="subtle"
            onClick={() => navigate(`${routes.reports.payableAging}?asOf=${todayIso()}`)}
          >
            {reportT('aging.payable.title')}
          </Button>
          <Tooltip label={t('reports.export')}>
            <Button
              variant="default"
              radius="md"
              leftSection={<IconDownload size={16} />}
              loading={exporting}
              onClick={exportExcel}
            >
              {t('reports.export')}
            </Button>
          </Tooltip>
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
          />
        )}
        {report.data && (
          <PayablesAgingBreakdown
            totals={report.data.totals}
            invoices={report.data.invoices}
            precision={report.data.precision}
            activeAge={activeAge}
            onSelect={(age) => {
              setActiveAge(age);
              resetPages();
            }}
          />
        )}

        {activeTab === 'payables' ? (
          <Stack gap="lg">
            <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
              <Group justify="space-between" align="center" wrap="wrap">
                {viewTabs}
                {hasFilters && (
                  <Button
                    variant="subtle"
                    size="xs"
                    leftSection={<IconX size={14} />}
                    onClick={clearFilters}
                    mr="md"
                  >
                    {t('reports.clearFilters')}
                  </Button>
                )}
              </Group>
              <Group px="md" py="sm" gap="sm" bg="var(--jurnal-color-table-header)" wrap="wrap">
                <TextInput
                  aria-label={t('reports.search')}
                  placeholder={t('reports.searchPlaceholder')}
                  leftSection={<IconSearch size={16} />}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.currentTarget.value);
                    resetPages();
                  }}
                  w={{ base: '100%', sm: 320 }}
                />
                <SupplierSelect
                  clearable
                  aria-label={t('reports.vendor')}
                  placeholder={t('reports.allVendors')}
                  value={vendor}
                  onChange={(id) => {
                    setSearchParams(id ? { vendor: id } : {});
                    resetPages();
                  }}
                  w={{ base: '100%', sm: 220 }}
                />
                <Select
                  aria-label={t('reports.ageFilter')}
                  value={activeAge}
                  onChange={(value) => {
                    setActiveAge((value ?? 'all') as PayablesAgeFilter);
                    resetPages();
                  }}
                  data={[
                    { value: 'all', label: t('reports.allAges') },
                    { value: 'current', label: t('reports.col.current') },
                    { value: 'days1to30', label: t('reports.col.days1to30') },
                    { value: 'days31to60', label: t('reports.col.days31to60') },
                    { value: 'days61to90', label: t('reports.col.days61to90') },
                    { value: 'over90', label: t('reports.col.over90') },
                    { value: 'overdue', label: t('reports.kpi.overdue') },
                    { value: 'dueWithin7', label: t('reports.kpi.dueWithin7') },
                  ]}
                  w={{ base: '100%', sm: 210 }}
                />
              </Group>
              <Stack p="md" gap="md">
                {tableView === 'vendor' ? (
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
                      setTableView('invoice');
                      resetPages();
                    }}
                    isFiltered={hasFilters}
                  />
                ) : (
                  <PayableBillsTable
                    data={report.data}
                    invoices={report.data?.invoices ? invoicesPage.items : undefined}
                    bills={billDetails.items}
                    isLoading={report.isLoading}
                    isError={report.isError}
                    detailError={billDetails.isError}
                    detailLoading={billDetails.isLoading}
                    canReadBills={canReadBills}
                    canCreatePaymentRequest={can(PURCHASE_MENU.paymentRequests, 'create')}
                    onRetry={() => Promise.all([retryReport(), billDetails.refetch()])}
                    page={invoicesPage.page}
                    pageCount={invoicesPage.pageCount}
                    total={invoicesPage.total}
                    onPageChange={setInvoicePage}
                    isFiltered={hasFilters}
                  />
                )}
              </Stack>
            </Paper>
          </Stack>
        ) : (
          <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
            {viewTabs}
            <RetentionFilters
              search={search}
              vendor={retentionVendor}
              status={retentionStatus}
              rows={retention.data?.rows ?? []}
              onSearchChange={(value) => {
                setSearch(value);
                setRetentionPage(1);
              }}
              onVendorChange={(value) => {
                setRetentionVendor(value);
                setRetentionPage(1);
              }}
              onStatusChange={(value) => {
                setRetentionStatus(value);
                setRetentionPage(1);
              }}
            />
            <Stack p="md">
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
                isFiltered={Boolean(search.trim() || retentionVendor || retentionStatus)}
              />
            </Stack>
          </Paper>
        )}
      </Stack>
    </PageFrame>
  );
}
