import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import {
  Alert,
  ActionIcon,
  Badge,
  Group,
  Menu,
  Pagination,
  Paper,
  Skeleton,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconCircleCheck,
  IconDotsVertical,
  IconFileInvoice,
  IconReceipt,
  IconShoppingCart,
} from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import type {
  PayablesAging,
  PayableInvoice,
  PurchaseBill,
} from '@/module/purchases/domain/purchaseDocuments';
import { routes } from '@/router/routes';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';
import classes from './PayableBillsTable.module.css';

interface PayableBillsTableProps {
  data: PayablesAging | undefined;
  invoices?: PayableInvoice[];
  bills?: PurchaseBill[];
  isLoading: boolean;
  isError: boolean;
  detailError?: boolean;
  detailLoading?: boolean;
  canReadBills: boolean;
  canCreatePaymentRequest?: boolean;
  onRetry: () => void;
  page?: number;
  pageCount?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  isFiltered?: boolean;
}

const COLUMNS = 10;
const amountStyle = { whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const;

/** Report aging is authoritative; bill details enrich each row when document access is available. */
export const PayableBillsTable = ({
  data,
  invoices,
  bills = [],
  isLoading,
  isError,
  detailError = false,
  detailLoading = false,
  canReadBills,
  canCreatePaymentRequest = false,
  onRetry,
  page,
  pageCount,
  total,
  onPageChange,
  isFiltered = false,
}: Readonly<PayableBillsTableProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const rows = invoices ?? data?.invoices ?? [];
  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  const invoiceRowsUnavailable = Boolean(
    data && invoices === undefined && data.invoices === undefined
  );

  const body = () => {
    if (isLoading) {
      return Array.from({ length: 4 }, (_, index) => (
        // eslint-disable-next-line react/no-array-index-key
        <Table.Tr key={`skeleton-${index}`}>
          <Table.Td colSpan={COLUMNS}>
            <Skeleton height={16} />
          </Table.Td>
        </Table.Tr>
      ));
    }
    if (isError) {
      return (
        <Table.Tr>
          <Table.Td colSpan={COLUMNS} p={0}>
            <EmptyState
              icon={<IconAlertCircle size={32} stroke={1.6} />}
              color="red"
              title={t('list.errorTitle')}
              description={t('list.errorDescription')}
              actionLabel={t('common.retry')}
              onAction={onRetry}
            />
          </Table.Td>
        </Table.Tr>
      );
    }
    if (invoiceRowsUnavailable) {
      return (
        <Table.Tr>
          <Table.Td colSpan={COLUMNS}>
            <Text size="sm" c="dimmed" ta="center" py="md">
              {t('reports.invoiceRowsUnavailable')}
            </Text>
          </Table.Td>
        </Table.Tr>
      );
    }
    if (rows.length === 0) {
      return (
        <Table.Tr>
          <Table.Td colSpan={COLUMNS} p={0}>
            <EmptyState
              icon={<IconCircleCheck size={32} stroke={1.6} />}
              title={t(isFiltered ? 'reports.searchEmptyTitle' : 'reports.emptyTitle')}
              description={t(
                isFiltered ? 'reports.searchEmptyDescription' : 'reports.emptyDescription'
              )}
            />
          </Table.Td>
        </Table.Tr>
      );
    }
    return rows.map((invoice) => {
      const bill = billById.get(invoice.id);
      const dueDate = invoice.dueDate || bill?.dueDate || '';
      const statusLabel = bill?.displayStatusLabel || bill?.statusLabel || '';
      return (
        <Table.Tr key={invoice.id}>
          <Table.Td>
            {canReadBills ? (
              <Link
                className={classes.invoiceLink}
                to={routes.purchases.billDetail.replace(':id', invoice.id)}
              >
                {invoice.transactionNumber}
              </Link>
            ) : (
              <Text size="sm" fw={600}>
                {invoice.transactionNumber}
              </Text>
            )}
            {invoice.vendorInvoiceNumber && (
              <Text size="xs" c="dimmed">
                {invoice.vendorInvoiceNumber}
              </Text>
            )}
          </Table.Td>
          <Table.Td>
            <Text size="sm">{bill?.vendor.name || invoice.vendorName}</Text>
          </Table.Td>
          <Table.Td style={{ whiteSpace: 'nowrap' }}>
            <Text size="sm">{bill ? formatDay(bill.date, currentLanguage) : '—'}</Text>
          </Table.Td>
          <Table.Td style={{ whiteSpace: 'nowrap' }}>
            <Text size="sm">{formatDay(dueDate, currentLanguage)}</Text>
          </Table.Td>
          <Table.Td>
            <Badge
              variant="light"
              color={invoice.daysOverdue > 0 ? 'red' : 'green'}
              radius="sm"
              tt="none"
            >
              {invoice.daysOverdue > 0
                ? t('reports.bills.late', { count: invoice.daysOverdue })
                : t('reports.bills.notDue')}
            </Badge>
          </Table.Td>
          <Table.Td ta="right" style={amountStyle}>
            <Text size="sm">{bill ? formatAmount(bill.total, data?.precision) : '—'}</Text>
          </Table.Td>
          <Table.Td ta="right" style={amountStyle}>
            <Text size="sm">{bill ? formatAmount(bill.paidAmount, data?.precision) : '—'}</Text>
          </Table.Td>
          <Table.Td ta="right" style={amountStyle}>
            <Text size="sm" fw={700}>
              {formatAmount(bill?.remainingAmount ?? invoice.remainingAmount, data?.precision)}
            </Text>
          </Table.Td>
          <Table.Td style={{ whiteSpace: 'nowrap' }}>
            {statusLabel ? <Badge variant="light">{statusLabel}</Badge> : <Text size="sm">—</Text>}
          </Table.Td>
          <Table.Td ta="right">
            <Menu position="bottom-end" withinPortal>
              <Menu.Target>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  aria-label={t('reports.invoiceActions', { number: invoice.transactionNumber })}
                >
                  <IconDotsVertical size={18} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                {canReadBills && (
                  <Menu.Item
                    component={Link}
                    to={routes.purchases.billDetail.replace(':id', invoice.id)}
                    leftSection={<IconFileInvoice size={16} />}
                  >
                    {t('reports.viewInvoice')}
                  </Menu.Item>
                )}
                {canCreatePaymentRequest &&
                  bill &&
                  bill.requestableAmount > 0 &&
                  (bill.status === 'VERIFIED' || bill.status === 'PARTIAL_PAID') && (
                    <Menu.Item
                      component={Link}
                      to={`${routes.purchases.paymentRequestAdd}?bill=${encodeURIComponent(invoice.id)}`}
                      leftSection={<IconReceipt size={16} />}
                    >
                      {t('reports.requestPayment')}
                    </Menu.Item>
                  )}
                {canReadBills && bill?.purchaseOrderId && (
                  <Menu.Item
                    component={Link}
                    to={routes.purchases.orderDetail.replace(':id', bill.purchaseOrderId)}
                    leftSection={<IconShoppingCart size={16} />}
                  >
                    {t('reports.viewOrder')}
                  </Menu.Item>
                )}
              </Menu.Dropdown>
            </Menu>
          </Table.Td>
        </Table.Tr>
      );
    });
  };

  return (
    <Stack gap="sm">
      {detailError && (
        <Alert color="orange" title={t('reports.billDetail')}>
          {t('reports.detailsUnavailable')}
        </Alert>
      )}
      {!canReadBills && rows.length > 0 && (
        <Alert color="gray" title={t('reports.billDetail')}>
          {t('reports.invoiceDetailsNoAccess')}
        </Alert>
      )}
      {canReadBills && detailLoading && rows.length > 0 && (
        <Text size="xs" c="dimmed" role="status">
          {t('reports.invoiceDetailsLoading')}
        </Text>
      )}
      <Paper withBorder radius="md" bg="white" p={0} style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer type="native" minWidth={1360}>
          <Table
            className={tableClasses.table}
            verticalSpacing="sm"
            horizontalSpacing="md"
            highlightOnHover
          >
            <Table.Thead bg="var(--jurnal-color-surface-hover)">
              <Table.Tr>
                <Table.Th className={classes.columnHeader}>{t('reports.bills.col.bill')}</Table.Th>
                <Table.Th className={classes.columnHeader}>
                  {t('reports.bills.col.vendor')}
                </Table.Th>
                <Table.Th className={classes.columnHeader}>{t('reports.bills.col.date')}</Table.Th>
                <Table.Th className={classes.columnHeader}>{t('reports.bills.col.due')}</Table.Th>
                <Table.Th className={classes.columnHeader}>{t('reports.bills.col.age')}</Table.Th>
                <Table.Th className={classes.columnHeader} ta="right">
                  {t('reports.bills.col.total')}
                </Table.Th>
                <Table.Th className={classes.columnHeader} ta="right">
                  {t('reports.bills.col.paid')}
                </Table.Th>
                <Table.Th className={classes.columnHeader} ta="right">
                  {t('reports.bills.col.remaining')}
                </Table.Th>
                <Table.Th className={classes.columnHeader}>
                  {t('reports.bills.col.status')}
                </Table.Th>
                <Table.Th className={classes.columnHeader} ta="right">
                  {t('reports.actions')}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>{body()}</Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
      {page !== undefined && pageCount && pageCount > 1 && onPageChange && (
        <Group justify="space-between" align="center">
          <Text size="xs" c="dimmed">
            {t('reports.filteredCount', { shown: rows.length, total: total ?? rows.length })}
          </Text>
          <Pagination
            total={pageCount}
            value={page}
            onChange={onPageChange}
            size="sm"
            withEdges
            aria-label={t('reports.billDetail')}
          />
        </Group>
      )}
    </Stack>
  );
};
