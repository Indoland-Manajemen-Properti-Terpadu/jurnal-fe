import { Box, Button, Group, Stack } from '@mantine/core';
import { IconArrowsExchange, IconDownload } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { useTransferActionItems } from '@/module/approval-badges';
import {
  InventoryNeedActionsCard,
  type InventoryNeedActionItem,
} from '@/module/inventory/presentation/components/shared/InventoryNeedActionsCard';
import {
  transferDetailPath,
  transferNewPath,
} from '@/module/inventory/presentation/components/shared/stockLinks';
import { BalancesTab } from '@/module/inventory/presentation/components/stock/BalancesTab';
import { HistoryTab } from '@/module/inventory/presentation/components/stock/HistoryTab';
import { StockTabList } from '@/module/inventory/presentation/components/stock/StockTabList';
import { TransfersTab } from '@/module/inventory/presentation/components/stock/TransfersTab';
import { useStockFilters } from '@/module/inventory/presentation/components/stock/useStockFilters';
import { useStockExport } from '@/module/inventory/presentation/hooks/useStockExport';
import { useStockRights } from '@/module/inventory/presentation/hooks/useStockQueries';
import { useMyGrants } from '@/module/user-management';
import { dateFormatV1 } from '@/utils/formatDate';
import { OpeningActions, OpeningList, useOpeningStock } from '../components/stock/OpeningStock';

export default function StockMovementsPage() {
  const { t } = useTranslation('stockMovements');
  const navigate = useNavigate();
  const { values: filters, update, today } = useStockFilters();
  const opening = useOpeningStock(() => update({ tab: 'opening' }));
  const values =
    filters.tab === 'opening' && !opening.read ? { ...filters, tab: 'balances' as const } : filters;
  const { card, transfer, value } = useStockRights();
  const { canRead, grants } = useMyGrants();
  const canDecideTransfers = Boolean(canRead('JP-STOCK-TRF-APR') || grants.isSuperAdmin);
  const transferActions = useTransferActionItems(canDecideTransfers, grants.isSuperAdmin);
  const exporter = useStockExport();

  const actionItems: InventoryNeedActionItem[] = (transferActions.data ?? []).map((item) => ({
    key: item.id,
    title: t('needAction.transferTitle'),
    reference: item.number,
    description: `${item.fromName || t('warehouseMissing')} → ${item.toName || t('warehouseMissing')}`,
    meta: [
      ...(item.waitingFor.length > 0
        ? [t('needAction.waitingFor', { roles: item.waitingFor.join(', ') })]
        : []),
      ...(item.createdByName ? [t('needAction.createdBy', { name: item.createdByName })] : []),
      t('needAction.submitted', { date: dateFormatV1(item.createdAt || item.date, 'D MMM YYYY') }),
    ],
    actionLabel: t('needAction.transferAction'),
    href: transferDetailPath(item.id),
    waitingSince: item.createdAt || item.date,
  }));
  const actionCopy = {
    trigger: t('needAction.trigger'),
    title: t('needAction.title'),
    subtitle: t('needAction.subtitle', { count: actionItems.length }),
    close: t('needAction.close'),
    loadFailed: t('needAction.loadFailed'),
    retry: t('needAction.retry'),
    emptyTitle: t('needAction.emptyTitle'),
    emptyBody: t('needAction.emptyBody'),
    emptyFilterTitle: t('needAction.emptyFilterTitle'),
    emptyFilterBody: t('needAction.emptyFilterBody'),
    filterLabel: t('needAction.filterLabel'),
    filters: {
      all: (count: number) => t('needAction.filters.all', { count }),
      longRunning: (count: number) => t('needAction.filters.longRunning', { count }),
      overdue: (count: number) => t('needAction.filters.overdue', { count }),
      new: (count: number) => t('needAction.filters.new', { count }),
    },
    waitingToday: t('needAction.waitingToday'),
    waitingDays: (count: number) => t('needAction.waitingDays', { count }),
    paginationLabel: t('needAction.paginationLabel'),
    showing: (from: number, to: number, total: number) =>
      t('needAction.showing', { from, to, total }),
  };

  const canExport =
    card.read && value.read && values.tab !== 'transfers' && values.tab !== 'opening';

  const exportCurrent = () => {
    if (values.tab === 'balances') {
      exporter.run(
        'balances',
        {
          asOf: values.asOf || undefined,
          warehouse: values.warehouse || undefined,
          categoryId: values.category || undefined,
        },
        today
      );
      return;
    }
    exporter.run(
      'movements',
      {
        startDate: values.from,
        endDate: values.to,
        warehouse: values.warehouse || undefined,
        product: values.product || undefined,
        types: values.type.split(',').filter(Boolean),
        categoryId: values.category || undefined,
        search: values.doc || undefined,
      },
      today
    );
  };

  const tabList = (
    <StockTabList
      value={values.tab}
      onChange={(tab) => update({ tab })}
      openingCount={
        opening.read ? opening.docs.filter((x) => x.status === 'pending').length : undefined
      }
      transferApprovalCount={actionItems.length}
    />
  );

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconArrowsExchange}
            title={t('title')}
            description={t('description')}
            actions={
              <Group gap="xs">
                {canDecideTransfers && (
                  <InventoryNeedActionsCard
                    items={actionItems}
                    loading={transferActions.isLoading}
                    failed={transferActions.isError}
                    onRetry={() => transferActions.refetch()}
                    copy={actionCopy}
                  />
                )}
                {canExport && (
                  <Button
                    variant="default"
                    leftSection={<IconDownload size={16} />}
                    loading={exporter.loading}
                    onClick={exportCurrent}
                  >
                    {t('export')}
                  </Button>
                )}
                {opening.create ? (
                  <OpeningActions
                    state={opening}
                    transfer={transfer.create ? () => navigate(transferNewPath()) : undefined}
                  />
                ) : (
                  transfer.create && (
                    <Button
                      color="primary"
                      leftSection={<IconArrowsExchange size={16} />}
                      onClick={() => navigate(transferNewPath())}
                    >
                      {t('transfer')}
                    </Button>
                  )
                )}
              </Group>
            }
          />
          {values.tab === 'opening' && (
            <Stack>
              {tabList}
              <OpeningList state={opening} />
            </Stack>
          )}
          {values.tab === 'balances' && (
            <BalancesTab filters={values} today={today} update={update} tabList={tabList} />
          )}
          {values.tab === 'history' && (
            <HistoryTab filters={values} today={today} update={update} tabList={tabList} />
          )}
          {values.tab === 'transfers' && (
            <TransfersTab filters={values} update={update} tabList={tabList} />
          )}
        </Stack>
      </Box>
    </AppShellLayout>
  );
}
