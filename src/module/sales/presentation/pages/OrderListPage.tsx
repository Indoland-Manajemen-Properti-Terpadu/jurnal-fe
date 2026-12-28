import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Paper,
  Stack,
  Tabs,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  IconArchive,
  IconCircleCheck,
  IconClipboardList,
  IconFilterOff,
  IconPlayerPlay,
  IconPlus,
  IconRefresh,
  IconSearch,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { SalesNeedActionsDialog } from '../components/SalesNeedActionsDialog';
import { formatCount } from '../../domain/saleFormat';
import { ORDER_TABS, type OrderTab } from '../../domain/saleOrder';
import { OrderSummaryStrip } from '../components/orders/OrderSummaryStrip';
import { OrderTable } from '../components/orders/OrderTable';
import listStyles from '../components/shared/listTables.module.css';
import { SaleListExportMenu } from '../components/shared/SaleListExportMenu';
import { useOrderActions } from '../hooks/useOrderActions';
import { useOrders } from '../hooks/useOrderQueries';
import { useOrderRights } from '../hooks/useOrderRights';
import { useSalesPeriod } from '../hooks/useSalesPeriod';
import { SalesPeriodFilter } from '../components/shared/SalesPeriodFilter';

const TAB_ICONS = { running: IconPlayerPlay, finished: IconCircleCheck, cancelled: IconArchive };

export function OrderListPage() {
  const navigate = useNavigate();
  const { t } = useTranslation('salesOrders');
  const { t: tSales } = useTranslation('sales');
  const rights = useOrderRights();
  const period = useSalesPeriod();
  const { handlers, dialogs } = useOrderActions();

  const [tab, setTab] = useState<OrderTab>('running');
  const [searchInput, setSearchInput] = useState('');
  const [search] = useDebouncedValue(searchInput, 400);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  useEffect(
    () => setPage(1),
    [search, tab, limit, period.period, period.range[0], period.range[1]]
  );

  const exportParams = {
    tab,
    search: search.trim() || undefined,
    ...(search.trim() ? {} : period.dates),
    page,
    limit,
  };
  const query = useOrders(exportParams);
  const summary = query.data?.summary;
  const isFiltered = Boolean(search.trim()) || period.period !== 'month';
  const goCreate = () => navigate(routes.sales.orderAdd);
  const tabLabel = (key: OrderTab) =>
    summary ? t(`tabs.${key}Count`, { count: formatCount(summary.counts[key]) }) : t(`tabs.${key}`);

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconClipboardList}
            title={t('page.title')}
            description={t('page.description')}
            actions={
              <Group gap="xs">
                <SalesNeedActionsDialog kind="orders" />
                <Tooltip label={t('page.refreshTooltip')} withArrow>
                  <ActionIcon
                    variant="default"
                    size="lg"
                    radius="md"
                    onClick={() => query.refetch()}
                    loading={query.isFetching}
                    aria-label={t('page.refreshAria')}
                  >
                    <IconRefresh size={18} />
                  </ActionIcon>
                </Tooltip>
                {rights.create && (
                  <Button color="primary" leftSection={<IconPlus size={18} />} onClick={goCreate}>
                    {t('page.create')}
                  </Button>
                )}
              </Group>
            }
          />

          <OrderSummaryStrip summary={summary} isLoading={query.isLoading} />

          <Paper withBorder radius="lg" p={0} bg="white" className={listStyles.surface}>
            <Tabs
              value={tab}
              onChange={(value) => setTab((value as OrderTab) || 'running')}
              color="primary"
              variant="pills"
              radius="md"
            >
              <Tabs.List className={listStyles.tabs}>
                {ORDER_TABS.map((key) => {
                  const TabIcon = TAB_ICONS[key];
                  return (
                    <Tabs.Tab key={key} value={key} leftSection={<TabIcon size={16} />}>
                      {tabLabel(key)}
                    </Tabs.Tab>
                  );
                })}
              </Tabs.List>

              <Stack gap={0}>
                <Group className={listStyles.filters} gap="sm" wrap="wrap" align="flex-end">
                  <TextInput
                    placeholder={t('filters.search')}
                    aria-label={t('filters.searchAria')}
                    leftSection={<IconSearch size={16} />}
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.currentTarget.value)}
                    style={{ flex: '1 1 260px', maxWidth: 360 }}
                  />
                  <SalesPeriodFilter />
                  {search.trim() && <span>{tSales('period.searchAll')}</span>}
                  {isFiltered && (
                    <Button
                      variant="subtle"
                      color="gray"
                      leftSection={<IconFilterOff size={16} />}
                      onClick={() => {
                        setSearchInput('');
                        period.setPeriod('month');
                      }}
                    >
                      {t('filters.reset')}
                    </Button>
                  )}
                  <SaleListExportMenu
                    kind="orders"
                    count={query.data?.pagination.total ?? 0}
                    params={{
                      tab,
                      search: search.trim() || undefined,
                      ...(search.trim()
                        ? { period: 'all' }
                        : period.period === 'all'
                          ? { period: 'all' }
                          : period.dates),
                    }}
                  />
                </Group>
                <div className={listStyles.content}>
                  <OrderTable
                    orders={query.data?.items ?? []}
                    tab={tab}
                    isLoading={query.isLoading}
                    isError={query.isError}
                    isFiltered={isFiltered}
                    page={page}
                    totalPages={query.data?.pagination.totalPages || 1}
                    total={query.data?.pagination.total || 0}
                    limit={limit}
                    handlers={handlers}
                    rights={rights}
                    onPageChange={setPage}
                    onLimitChange={setLimit}
                    onRetry={() => query.refetch()}
                    onCreateNew={goCreate}
                  />
                </div>
              </Stack>
            </Tabs>
          </Paper>
        </Stack>
      </Box>
      {dialogs}
    </AppShellLayout>
  );
}

export default OrderListPage;
