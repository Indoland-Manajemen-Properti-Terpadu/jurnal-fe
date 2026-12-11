import { Fragment, useState } from 'react';
import { Box, Pagination, Stack, Table, Text } from '@mantine/core';
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { displayDate, formatAmount, formatCount } from '@/module/reports/domain/reportFormat';
import type {
  AgingAmounts,
  AgingBucket,
  AgingGroup,
  AgingKind,
  AgingInvoice,
  AgingReport,
} from '@/module/reports/domain/agingReport.types';
import classes from '../../pages/AgingReportPage.module.css';

const buckets: AgingBucket[] = ['current', 'days1to30', 'days31to60', 'days61to90', 'over90'];
const pageSize = 50;

export function AgingReportTable({
  report,
  kind,
  groupBy,
  expanded,
  onToggle,
}: {
  report: AgingReport;
  kind: AgingKind;
  groupBy: AgingGroup;
  expanded: string[];
  onToggle: (id: string) => void;
}) {
  const { t } = useTranslation('reports');
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(report.rows.length / pageSize));
  const visibleRows = report.rows.slice(
    (Math.min(page, pageCount) - 1) * pageSize,
    Math.min(page, pageCount) * pageSize
  );
  const amount = (value: number) => (value === 0 ? '–' : formatAmount(value, report.precision));
  const invoiceRoute = (invoice: AgingInvoice) =>
    invoice.documentType === 'sale'
      ? routes.sales.detail.replace(':id', invoice.id)
      : invoice.documentType === 'expense'
        ? routes.costs.detail.replace(':id', invoice.id)
        : routes.purchases.billDetail.replace(':id', invoice.id);
  const cells = (values: AgingAmounts) => (
    <>
      {buckets.map((bucket) => (
        <Table.Td key={bucket} ta="right">
          {amount(values[bucket])}
        </Table.Td>
      ))}
      <Table.Td ta="right" fw={700}>
        {amount(values.total)}
      </Table.Td>
    </>
  );

  return (
    <Stack gap={0}>
      <Box className={classes.tableScroll}>
        <Table withRowBorders={false} horizontalSpacing="md" verticalSpacing="md" miw={900}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>
                {groupBy === 'invoice'
                  ? t('aging.invoice')
                  : groupBy === 'unit'
                    ? t('aging.unit')
                    : kind === 'receivable'
                      ? t('aging.customer')
                      : t('aging.vendor')}
              </Table.Th>
              {buckets.map((bucket) => (
                <Table.Th key={bucket} ta="right">
                  {t(`aging.bucket.${bucket}`)}
                </Table.Th>
              ))}
              <Table.Th ta="right">{t('aging.total')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {visibleRows.map((row) => (
              <Fragment key={row.id}>
                <Table.Tr
                  className={classes.groupRow}
                  role="button"
                  tabIndex={0}
                  aria-expanded={expanded.includes(row.id)}
                  aria-label={`${t('aging.details')} ${row.name}`}
                  onClick={() => onToggle(row.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onToggle(row.id);
                    }
                  }}
                >
                  <Table.Td>
                    <Box className={classes.rowLabel}>
                      {expanded.includes(row.id) ? (
                        <IconChevronDown size={14} aria-hidden="true" />
                      ) : (
                        <IconChevronRight size={14} aria-hidden="true" />
                      )}
                      <Text span size="sm" fw={600} c="primary">
                        {row.name}
                      </Text>
                    </Box>
                    <Text size="xs" c="dimmed" pl="lg">
                      {t('aging.invoiceCount', { count: row.invoiceCount })}
                    </Text>
                  </Table.Td>
                  {cells(row)}
                </Table.Tr>
                {expanded.includes(row.id) &&
                  row.invoices.map((invoice) => (
                    <Table.Tr key={`${row.id}-${invoice.id}`} className={classes.invoiceRow}>
                      <Table.Td pl="xl">
                        <Text component={Link} to={invoiceRoute(invoice)} size="sm" fw={600}>
                          {invoice.transactionNumber}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {displayDate(invoice.transactionDate)} · {t('aging.due')}{' '}
                          {displayDate(invoice.dueDate)}
                        </Text>
                      </Table.Td>
                      {buckets.map((bucket) => (
                        <Table.Td key={bucket} ta="right">
                          {invoice.agingBucket === bucket ? amount(invoice.remainingAmount) : '–'}
                        </Table.Td>
                      ))}
                      <Table.Td ta="right">{amount(invoice.remainingAmount)}</Table.Td>
                    </Table.Tr>
                  ))}
              </Fragment>
            ))}
            {report.rows.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={7} ta="center" py="xl">
                  <Text fw={600}>{t('aging.empty')}</Text>
                  <Text size="sm" c="dimmed">
                    {t('aging.emptyHint')}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
            <Table.Tr className={classes.totalRow}>
              <Table.Td fw={700}>{t('aging.total')}</Table.Td>
              {cells(report.totals)}
            </Table.Tr>
            <Table.Tr className={classes.percentRow}>
              <Table.Td>{t('aging.percentTotal')}</Table.Td>
              {buckets.map((bucket) => (
                <Table.Td key={bucket} ta="right">
                  {report.percentages[bucket]}%
                </Table.Td>
              ))}
              <Table.Td ta="right">{report.percentages.total}%</Table.Td>
            </Table.Tr>
          </Table.Tbody>
        </Table>
      </Box>
      {pageCount > 1 && (
        <Box className={classes.pagination}>
          <Text size="xs" c="dimmed">
            {t('aging.showingRows', {
              from: formatCount((Math.min(page, pageCount) - 1) * pageSize + 1),
              to: formatCount(Math.min(Math.min(page, pageCount) * pageSize, report.rows.length)),
              total: formatCount(report.rows.length),
            })}
          </Text>
          <Pagination
            total={pageCount}
            value={Math.min(page, pageCount)}
            onChange={setPage}
            size="sm"
            radius="md"
            withEdges
            className={classes.paginationControls}
            aria-label={t('aging.pages')}
          />
        </Box>
      )}
    </Stack>
  );
}
