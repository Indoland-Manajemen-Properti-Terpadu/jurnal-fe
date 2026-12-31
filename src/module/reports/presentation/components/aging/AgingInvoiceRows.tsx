import { Alert, Button, Group, Skeleton, Table, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import {
  AGING_BUCKETS,
  type AgingInvoice,
  type AgingTableFilters,
} from '@/module/reports/domain/agingReport.types';
import { displayDate, formatAmount, formatCount } from '@/module/reports/domain/reportFormat';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import classes from '../../pages/AgingReportPage.module.css';

const invoiceRoute = ({ documentType, id }: AgingInvoice) => {
  if (documentType === 'sale') return routes.sales.detail.replace(':id', id);
  if (documentType === 'expense') return routes.costs.detail.replace(':id', id);
  return routes.purchases.billDetail.replace(':id', id);
};

/** One invoice under the aging bucket it is in. `showParty` is for a table that lists invoices only. */
export function AgingInvoiceRow({
  invoice,
  precision,
  showParty = false,
}: {
  invoice: AgingInvoice;
  precision: number;
  showParty?: boolean;
}) {
  const { t } = useTranslation('reports');
  const color = invoice.remainingAmount < 0 ? 'red' : undefined;
  const amount = formatAmount(invoice.remainingAmount, precision);

  return (
    <Table.Tr className={showParty ? undefined : classes.invoiceRow}>
      <Table.Td pl={showParty ? undefined : 'xl'}>
        <Text component={Link} to={invoiceRoute(invoice)} size="sm" fw={600}>
          {invoice.transactionNumber}
        </Text>
        <Text size="xs" c="dimmed">
          {showParty && invoice.party ? `${invoice.party.name} · ` : ''}
          {displayDate(invoice.transactionDate)} · {t('aging.due')} {displayDate(invoice.dueDate)}
        </Text>
        <Text size="xs" c="dimmed">
          {invoice.daysPastDue > 0
            ? t('aging.daysOverdue', { count: formatCount(invoice.daysPastDue) })
            : t('aging.notOverdue')}
        </Text>
      </Table.Td>
      {AGING_BUCKETS.map((bucket) => (
        <Table.Td key={bucket} ta="right" c={color}>
          {invoice.agingBucket === bucket ? amount : '–'}
        </Table.Td>
      ))}
      <Table.Td ta="right" c={color}>
        {amount}
      </Table.Td>
    </Table.Tr>
  );
}

/** The invoices of an opened row, read when it opens. */
export function AgingInvoiceRows({
  filters,
  groupId,
  precision,
}: {
  filters: AgingTableFilters;
  groupId: string;
  precision: number;
}) {
  const { t } = useTranslation('reports');
  const { kind, asOf, groupBy, search, bucket } = filters;
  const query = useQuery({
    queryKey: ['aging-report', kind, 'invoices', asOf, groupBy, search, bucket, groupId],
    queryFn: ({ signal }) => agingReportApi.getInvoices(filters, groupId, signal),
  });

  if (query.data) {
    return query.data.map((invoice) => (
      <AgingInvoiceRow key={invoice.id} invoice={invoice} precision={precision} />
    ));
  }
  return (
    <Table.Tr className={classes.invoiceRow}>
      <Table.Td colSpan={AGING_BUCKETS.length + 2}>
        {query.isError ? (
          <Alert color="red" title={t('aging.loadFailed')}>
            <Group justify="space-between">
              <Text size="sm">{query.error.message}</Text>
              <Button variant="light" color="red" size="xs" onClick={() => query.refetch()}>
                {t('aging.retry')}
              </Button>
            </Group>
          </Alert>
        ) : (
          <Skeleton height={40} radius="md" aria-label={t('aging.loadingInvoices')} />
        )}
      </Table.Td>
    </Table.Tr>
  );
}
