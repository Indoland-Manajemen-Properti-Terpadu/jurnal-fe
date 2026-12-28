import { useState } from 'react';
import { Anchor, Group, Select, Table, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconClock, IconCoins, IconReceipt2, IconWallet } from '@tabler/icons-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import {
  PAYMENT_REQUEST_STATUSES,
  paymentRequestActions,
  paymentRequestAmountsVisible,
  vendorLabel,
  voucherProgress,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';
import { IssueVoucherDialog } from '@/module/purchases/presentation/components/paymentRequests/IssueVoucherDialog';
import { viewAction } from '@/module/purchases/presentation/components/lists/rowActions';
import { ListSummaryCards } from '@/module/purchases/presentation/components/lists/ListSummaryCards';
import { detailPath } from '@/module/purchases/presentation/components/hub/documentPaths';
import {
  AmountCell,
  NumberCell,
  TextCell,
} from '@/module/purchases/presentation/components/lists/cells';
import { ListShell } from '@/module/purchases/presentation/components/shared/ListShell';
import { PurchaseExportMenu } from '@/module/purchases/presentation/components/shared/PurchaseExportMenu';
import { exportPurchaseList } from '@/module/purchases/infrastructure/purchaseExportApi';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { useListState } from '@/module/purchases/presentation/components/shared/useListState';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { usePaymentRequests } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

export const PaymentRequestList = () => {
  const { t, currentLanguage } = useTranslation('purchases');
  const navigate = useNavigate();
  const { can } = usePurchaseAccess();
  const state = useListState();
  const year = new Date().getFullYear();
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const [period, setPeriod] = useState('year');
  const [startDate, setStartDate] = useState<string | null>(yearStart);
  const [endDate, setEndDate] = useState<string | null>(yearEnd);
  const [issuing, setIssuing] = useState<PaymentRequest | null>(null);
  const query = usePaymentRequests({
    ...state.params,
    startDate: startDate ?? undefined,
    endDate: endDate ?? undefined,
  });
  const canCreate = can(PURCHASE_MENU.paymentRequests, 'create');

  return (
    <>
      <ListShell
        exportAction={
          <PurchaseExportMenu
            fileName="permintaan-pembayaran"
            disabled={!query.data?.totalResults || query.isError || query.isLoading}
            description={t('exportMenu.count', { count: query.data?.totalResults ?? 0 })}
            download={(format) =>
              exportPurchaseList('paymentRequests', format, {
                ...state.params,
                startDate: startDate ?? undefined,
                endDate: endDate ?? undefined,
              })
            }
          />
        }
        summary={
          query.data?.summary && (
            <ListSummaryCards
              icons={[IconWallet, IconClock, IconReceipt2, IconWallet]}
              items={(
                [
                  ['total', query.data.summary.total],
                  ['pendingApproval', query.data.summary.pendingApproval],
                  ['waitingVoucher', query.data.summary.waitingVoucher],
                  ['waitingPayment', query.data.summary.waitingPayment],
                ] as const
              ).map(([key, value]) => ({
                label: t(`hub.listSummary.paymentRequests.${key}.label`),
                hint: t(`hub.listSummary.paymentRequests.${key}.hint`),
                value,
              }))}
            />
          )
        }
        searchValue={state.searchInput}
        onSearchChange={state.setSearch}
        searchPlaceholder={t('paymentRequests.list.search')}
        filtersBeforeStatus={
          <Group gap="sm" wrap="wrap">
            <Select
              value={period}
              onChange={(value) => {
                const next = value ?? 'all';
                if (next === 'custom') {
                  setPeriod(next);
                  return;
                }
                const today = new Date();
                const month = String(today.getMonth() + 1).padStart(2, '0');
                setPeriod(next);
                setStartDate(
                  next === 'year' ? yearStart : next === 'month' ? `${year}-${month}-01` : null
                );
                setEndDate(
                  next === 'year'
                    ? yearEnd
                    : next === 'month'
                      ? `${year}-${month}-${String(new Date(year, today.getMonth() + 1, 0).getDate()).padStart(2, '0')}`
                      : null
                );
                state.setPage(1);
              }}
              data={[
                { value: 'year', label: t('paymentRequests.list.periodYear') },
                { value: 'month', label: t('paymentRequests.list.periodMonth') },
                { value: 'all', label: t('paymentRequests.list.periodAll') },
                { value: 'custom', label: t('paymentRequests.list.periodCustom') },
              ]}
              aria-label={t('paymentRequests.list.period')}
              w={160}
            />
            <DatePickerInput
              value={startDate}
              onChange={(value) => {
                setStartDate(value);
                setPeriod('custom');
                state.setPage(1);
              }}
              valueFormat="DD/MM/YYYY"
              leftSection={<IconCalendar size={16} />}
              aria-label={t('paymentRequests.list.startDate')}
              placeholder={t('paymentRequests.list.startDate')}
              clearable
              w={150}
            />
            <Text size="sm" c="dimmed">
              s.d.
            </Text>
            <DatePickerInput
              value={endDate}
              onChange={(value) => {
                setEndDate(value);
                setPeriod('custom');
                state.setPage(1);
              }}
              valueFormat="DD/MM/YYYY"
              leftSection={<IconCalendar size={16} />}
              aria-label={t('paymentRequests.list.endDate')}
              placeholder={t('paymentRequests.list.endDate')}
              clearable
              w={150}
            />
          </Group>
        }
        statusValue={state.status}
        onStatusChange={state.setStatus}
        statusOptions={PAYMENT_REQUEST_STATUSES.map((status) => ({
          value: status,
          label: t(`status.${status}`),
        }))}
        columns={[
          { key: 'number', label: t('paymentRequests.list.col.request') },
          { key: 'vendor', label: t('paymentRequests.list.col.recipient'), minWidth: 180 },
          { key: 'kind', label: t('paymentRequests.list.col.kind') },
          { key: 'schedule', label: t('paymentRequests.list.col.schedule'), minWidth: 160 },
          { key: 'status', label: t('common.status') },
          { key: 'voucher', label: t('paymentRequests.list.col.voucher') },
          { key: 'amount', label: t('common.amount'), align: 'right' },
        ]}
        rows={query.data?.items}
        getKey={(row) => row.id}
        onRowClick={(row) => navigate(detailPath('paymentRequest', row.id))}
        renderCells={(row) => (
          <>
            <NumberCell
              kind="paymentRequest"
              id={row.id}
              number={row.number}
              sub={formatDay(row.date, currentLanguage)}
            />
            <TextCell value={vendorLabel(row) || '-'} maxWidth={260} />
            <TextCell
              value={
                row.kind === 'DP'
                  ? t('paymentRequests.list.kindDp')
                  : row.kind === 'SETTLEMENT'
                    ? t('paymentRequests.list.kindSettlement')
                    : t(`paymentRequests.kinds.${row.kind}`)
              }
            />
            <Table.Td style={{ whiteSpace: 'nowrap' }}>
              <Text size="sm">
                {row.paymentSchedule
                  ? formatDay(row.paymentSchedule, currentLanguage)
                  : t('paymentRequests.list.scheduleNotRecorded')}
              </Text>
              {row.depositAccount && (
                <Text size="xs" c="dimmed">
                  {t('paymentRequests.list.fundingAccountInline', {
                    account: `${row.depositAccount.accountNumber || '—'} · ${row.depositAccount.name}`,
                  })}
                </Text>
              )}
            </Table.Td>
            <Table.Td>
              <StatusBadge
                status={row.status}
                label={
                  row.status === 'APPROVED' || row.status === 'PROCESSED'
                    ? t(`paymentRequests.statusLabels.${row.status}`)
                    : row.statusLabel
                }
                englishLabel={
                  row.status === 'APPROVED' || row.status === 'PROCESSED'
                    ? t(`paymentRequests.statusLabels.${row.status}`)
                    : undefined
                }
              />
            </Table.Td>
            <Table.Td style={{ whiteSpace: 'nowrap' }}>
              {voucherProgress(row) ? (
                <Text size="sm" c="dimmed">
                  {t('paymentRequests.list.vouchersIssued', voucherProgress(row) ?? {})}
                </Text>
              ) : row.voucher ? (
                <>
                  <Anchor
                    component={Link}
                    to={detailPath('payment', row.voucher.id)}
                    size="sm"
                    fw={500}
                    c="primary.7"
                    onClick={(event) => event.stopPropagation()}
                  >
                    {row.voucher.number}
                  </Anchor>
                  {row.voucher.paidAt && (
                    <Text size="xs" c="dimmed">
                      {formatDay(row.voucher.paidAt.slice(0, 10), currentLanguage)}
                    </Text>
                  )}
                </>
              ) : (
                <Text size="sm" c="dimmed">
                  {t('paymentRequests.list.noVoucher')}
                </Text>
              )}
            </Table.Td>
            <AmountCell
              value={
                paymentRequestAmountsVisible(row.status, row.approval) ? row.amount : undefined
              }
            />
          </>
        )}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={query.refetch}
        isFiltered={state.isFiltered || period !== 'year'}
        onResetFilters={() => {
          state.reset();
          setPeriod('year');
          setStartDate(yearStart);
          setEndDate(yearEnd);
        }}
        page={state.page}
        totalPages={query.data?.totalPages ?? 0}
        totalResults={query.data?.totalResults ?? 0}
        onPageChange={state.setPage}
        noun={t('list.nouns.paymentRequest')}
        limit={state.limit}
        onLimitChange={state.setLimit}
        rowActions={(row) => [
          viewAction(t('list.view'), () => navigate(detailPath('paymentRequest', row.id))),
          ...(row.voucher
            ? [
                {
                  label: t('paymentRequests.list.viewVoucher'),
                  icon: <IconWallet size={16} />,
                  onClick: () =>
                    navigate(detailPath('payment', (row.voucher as { id: string }).id)),
                },
              ]
            : []),
          ...(paymentRequestActions(row).createVoucher && can(PURCHASE_MENU.payments, 'create')
            ? [
                {
                  label: t('paymentRequests.list.issueVoucher'),
                  icon: <IconWallet size={16} />,
                  onClick: () => setIssuing(row),
                },
              ]
            : []),
        ]}
        empty={{
          icon: <IconCoins size={32} stroke={1.6} />,
          title: t('paymentRequests.list.emptyTitle'),
          description: t('paymentRequests.list.emptyDescription'),
          actionLabel: canCreate ? t('paymentRequests.list.create') : undefined,
          onAction: canCreate ? () => navigate(routes.purchases.paymentRequestAdd) : undefined,
        }}
      />
      {issuing && <IssueVoucherDialog request={issuing} opened onClose={() => setIssuing(null)} />}
    </>
  );
};
