import { Table } from '@mantine/core';
import { IconWallet } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { VOUCHER_STATUSES } from '@/module/purchases/domain/purchaseStatus';
import { detailPath } from '@/module/purchases/presentation/components/hub/documentPaths';
import {
  AmountCell,
  NumberCell,
  TextCell,
} from '@/module/purchases/presentation/components/lists/cells';
import { viewAction } from '@/module/purchases/presentation/components/lists/rowActions';
import { ListShell } from '@/module/purchases/presentation/components/shared/ListShell';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { useListState } from '@/module/purchases/presentation/components/shared/useListState';
import { usePayments } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { PurchaseExportMenu } from '@/module/purchases/presentation/components/shared/PurchaseExportMenu';
import { exportPurchaseList } from '@/module/purchases/infrastructure/purchaseExportApi';

export const PaymentVoucherList = () => {
  const { t, currentLanguage } = useTranslation('purchases');
  const navigate = useNavigate();
  const state = useListState();
  const query = usePayments(state.params);

  return (
    <ListShell
      periodState={state}
      exportAction={
        <PurchaseExportMenu
          fileName="payment-voucher"
          disabled={
            !query.data?.totalResults ||
            query.isError ||
            query.isFetching ||
            state.searchInput.trim() !== state.params.search
          }
          description={t('exportMenu.count', { count: query.data?.totalResults ?? 0 })}
          download={(format) => exportPurchaseList('payments', format, state.params)}
        />
      }
      searchValue={state.searchInput}
      onSearchChange={state.setSearch}
      searchPlaceholder={t('payments.list.search')}
      statusValue={state.status}
      onStatusChange={state.setStatus}
      statusOptions={VOUCHER_STATUSES.map((status) => ({
        value: status,
        label: t(`status.${status}`),
      }))}
      columns={[
        { key: 'number', label: t('payments.list.col.voucher') },
        { key: 'vendor', label: t('common.vendor'), minWidth: 180 },
        { key: 'status', label: t('common.status') },
        { key: 'amount', label: t('common.amount'), align: 'right' },
      ]}
      rows={query.data?.items}
      getKey={(row) => row.id}
      onRowClick={(row) => navigate(detailPath('payment', row.id))}
      renderCells={(row) => (
        <>
          <NumberCell
            kind="payment"
            id={row.id}
            number={row.number}
            sub={formatDay(row.date, currentLanguage)}
          />
          <TextCell value={row.vendor.name} maxWidth={260} />
          <Table.Td>
            <StatusBadge status={row.status} label={row.statusLabel} />
          </Table.Td>
          <AmountCell value={row.totalAmount} />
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
      noun={t('payments.list.noun')}
      limit={state.limit}
      onLimitChange={state.setLimit}
      rowActions={(row) => [
        viewAction(t('list.view'), () => navigate(detailPath('payment', row.id))),
      ]}
      empty={{
        icon: <IconWallet size={32} stroke={1.6} />,
        title: t('payments.list.emptyTitle'),
        description: t('payments.list.emptyDescription'),
      }}
    />
  );
};
