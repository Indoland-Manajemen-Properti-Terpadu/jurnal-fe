import { Table, Text } from '@mantine/core';
import { IconClipboardText, IconClock, IconFilePlus, IconShoppingCart } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { REQUEST_STATUSES } from '@/module/purchases/domain/purchaseStatus';
import { canCreateRequest } from '@/module/purchases/domain/requestAccess';
import { detailPath } from '@/module/purchases/presentation/components/hub/documentPaths';
import { viewAction } from '@/module/purchases/presentation/components/lists/rowActions';
import { ListSummaryCards } from '@/module/purchases/presentation/components/lists/ListSummaryCards';
import { NumberCell } from '@/module/purchases/presentation/components/lists/cells';
import { ListShell } from '@/module/purchases/presentation/components/shared/ListShell';
import { PurchaseExportMenu } from '@/module/purchases/presentation/components/shared/PurchaseExportMenu';
import { exportPurchaseList } from '@/module/purchases/infrastructure/purchaseExportApi';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { useListState } from '@/module/purchases/presentation/components/shared/useListState';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { useRequests } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

export const RequestList = () => {
  const { t, currentLanguage } = useTranslation('purchases');
  const navigate = useNavigate();
  const { can } = usePurchaseAccess();
  const state = useListState();
  const query = useRequests(state.params);
  const canCreate = canCreateRequest(can);

  return (
    <ListShell
      periodState={state}
      exportAction={
        <PurchaseExportMenu
          fileName="permintaan-pembelian"
          disabled={
            !query.data?.totalResults ||
            query.isError ||
            query.isFetching ||
            state.searchInput.trim() !== state.params.search
          }
          description={t('exportMenu.count', { count: query.data?.totalResults ?? 0 })}
          download={(format) => exportPurchaseList('requests', format, state.params)}
        />
      }
      summary={
        query.data?.summary && (
          <ListSummaryCards
            icons={[IconClipboardText, IconClock, IconShoppingCart, IconShoppingCart]}
            items={(
              [
                ['total', query.data.summary.total],
                ['waitingVerification', query.data.summary.waitingVerification],
                ['waitingProcurement', query.data.summary.waitingProcurement],
                ['inProcurement', query.data.summary.inProcurement],
              ] as const
            ).map(([key, value]) => ({
              label: t(`hub.listSummary.requests.${key}.label`),
              hint: t(`hub.listSummary.requests.${key}.hint`),
              value,
            }))}
          />
        )
      }
      searchValue={state.searchInput}
      onSearchChange={state.setSearch}
      searchPlaceholder={t('hub.requests.search')}
      statusValue={state.status}
      onStatusChange={state.setStatus}
      statusOptions={REQUEST_STATUSES.map((status) => ({
        value: status,
        label:
          status === 'SUBMITTED' || status === 'VERIFIED'
            ? t(`hub.requests.statusFilters.${status}`)
            : t(`status.${status}`),
      }))}
      columns={[
        { key: 'number', label: t('hub.requests.colRequest') },
        { key: 'purpose', label: t('common.purpose'), minWidth: 220 },
        { key: 'route', label: t('hub.requests.route') },
        { key: 'status', label: t('common.status') },
      ]}
      rows={query.data?.items}
      getKey={(row) => row.id}
      onRowClick={(row) => navigate(detailPath('request', row.id))}
      renderCells={(row) => (
        <>
          <NumberCell
            kind="request"
            id={row.id}
            number={row.number}
            sub={[formatDay(row.date, currentLanguage), row.requester?.name]
              .filter(Boolean)
              .join(' · ')}
          />
          <Table.Td style={{ maxWidth: 340 }}>
            <Text size="sm" fw={500} truncate>
              {row.purpose || '-'}
            </Text>
            {row.requiredDate && (
              <Text size="xs" c="dimmed">
                {t('hub.requests.neededOn', {
                  date: formatDay(row.requiredDate, currentLanguage),
                })}
              </Text>
            )}
          </Table.Td>
          <Table.Td>
            <Text size="sm" c={row.route ? undefined : 'dimmed'}>
              {row.route ? t(`hub.requests.routes.${row.route}`) : '-'}
            </Text>
          </Table.Td>
          <Table.Td>
            <StatusBadge
              status={row.status}
              label={
                row.status === 'SUBMITTED' || row.status === 'VERIFIED'
                  ? t(`hub.requests.statusFilters.${row.status}`)
                  : row.statusLabel
              }
              englishLabel={
                row.status === 'SUBMITTED' || row.status === 'VERIFIED'
                  ? t(`hub.requests.statusFilters.${row.status}`)
                  : undefined
              }
            />
          </Table.Td>
        </>
      )}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={query.refetch}
      isFiltered={state.isFiltered}
      onResetFilters={state.reset}
      page={state.page}
      totalPages={query.data?.totalPages ?? 0}
      totalResults={query.data?.totalResults ?? 0}
      onPageChange={state.setPage}
      noun={t('list.nouns.request')}
      limit={state.limit}
      onLimitChange={state.setLimit}
      rowActions={(row) => [
        viewAction(t('list.view'), () => navigate(detailPath('request', row.id))),
      ]}
      empty={{
        icon: <IconFilePlus size={32} stroke={1.6} />,
        title: t('hub.requests.emptyTitle'),
        description: t('hub.requests.emptyDescription'),
        actionLabel: canCreate ? t('hub.createRequest') : undefined,
        onAction: canCreate ? () => navigate(routes.purchases.requestAdd) : undefined,
      }}
    />
  );
};
