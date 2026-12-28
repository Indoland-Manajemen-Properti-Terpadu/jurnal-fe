import { useEffect, useReducer, useState } from 'react';
import { ActionIcon, Box, Group, Paper, Stack, Tooltip } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconCashBanknote, IconRefresh } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import listStyles from '../components/shared/listTables.module.css';
import { SaleListExportMenu } from '../components/shared/SaleListExportMenu';
import { monthRangeFromKey } from '../../domain/saleDateRange';
import {
  hasActivePaymentFilters,
  initialPaymentListState,
  paymentListParams,
  paymentListReducer,
} from '../../domain/salePaymentList';
import { SalePaymentSummaryStrip } from '../components/payments/SalePaymentSummaryStrip';
import { SalePaymentFilters } from '../components/payments/SalePaymentFilters';
import { SalePaymentTable } from '../components/payments/SalePaymentTable';
import { useSalePaymentSummary, useSalePayments } from '../hooks/useSaleQueries';
import { useSalesPeriod } from '../hooks/useSalesPeriod';

export function SalePaymentsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation('sales');
  const period = useSalesPeriod();
  const [state, dispatch] = useReducer(paymentListReducer, initialPaymentListState);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch] = useDebouncedValue(searchInput, 400);
  useEffect(() => {
    dispatch({ type: 'search', value: debouncedSearch });
  }, [debouncedSearch]);

  const query = useSalePayments(
    paymentListParams({ ...state, range: state.search.trim() ? [null, null] : period.range })
  );
  const exportParams = paymentListParams({
    ...state,
    range: state.search.trim() ? [null, null] : period.range,
  });
  const summaryQuery = useSalePaymentSummary(
    state.search.trim() ? { period: 'all' } : { ...period.dates, period: period.period }
  );
  const pagination = query.data?.pagination;
  const isFiltered =
    hasActivePaymentFilters({ ...state, range: [null, null] }) || period.period !== 'month';

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconCashBanknote}
            title={t('payments.title')}
            description={t('payments.description')}
            actions={
              <Tooltip label={t('payments.refreshTooltip')} withArrow>
                <ActionIcon
                  variant="default"
                  size="lg"
                  radius="md"
                  onClick={() => {
                    query.refetch();
                    summaryQuery.refetch();
                  }}
                  loading={query.isFetching}
                  aria-label={t('payments.refreshAria')}
                >
                  <IconRefresh size={18} />
                </ActionIcon>
              </Tooltip>
            }
          />

          <SalePaymentSummaryStrip summary={summaryQuery.data} isLoading={summaryQuery.isLoading} />

          <Paper withBorder radius="lg" p={0} bg="white" className={listStyles.surface}>
            <Stack gap={0}>
              <Group className={listStyles.filters} gap="sm" wrap="wrap" align="flex-end">
                <SalePaymentFilters
                  searchInput={searchInput}
                  onSearchInput={setSearchInput}
                  range={state.range}
                  onRange={(value) => dispatch({ type: 'range', value })}
                  customer={state.customer}
                  onCustomer={(value) => dispatch({ type: 'customer', value })}
                  paymentMethod={state.paymentMethod}
                  onPaymentMethod={(value) => dispatch({ type: 'paymentMethod', value })}
                  isFiltered={isFiltered}
                  onReset={() => {
                    setSearchInput('');
                    dispatch({ type: 'reset' });
                    period.setPeriod('month');
                  }}
                />
                <SaleListExportMenu
                  kind="payments"
                  count={pagination?.total ?? 0}
                  params={{ ...exportParams, page: undefined, limit: undefined }}
                />
              </Group>
              <div className={listStyles.content}>
                <SalePaymentTable
                  rows={query.data?.items ?? []}
                  isLoading={query.isLoading}
                  isError={query.isError}
                  isFiltered={isFiltered}
                  page={state.page}
                  totalPages={pagination?.totalPages || 1}
                  total={pagination?.total || 0}
                  limit={state.limit}
                  sortBy={state.sortBy}
                  sortOrder={state.sortOrder}
                  onSort={(by) => dispatch({ type: 'sort', by })}
                  onOpenPayment={(saleId, paymentId) =>
                    navigate(
                      `${routes.sales.detail.replace(':id', saleId)}?tab=payments&payment=${paymentId}`
                    )
                  }
                  onOpenCredit={(returnId) =>
                    navigate(routes.sales.returnDetail.replace(':id', returnId))
                  }
                  onPageChange={(value) => dispatch({ type: 'page', value })}
                  onLimitChange={(value) => dispatch({ type: 'limit', value })}
                  onRetry={() => query.refetch()}
                />
              </div>
            </Stack>
          </Paper>
        </Stack>
      </Box>
    </AppShellLayout>
  );
}

export default SalePaymentsPage;
