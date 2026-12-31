import { Fragment } from 'react';
import { Box, Pagination, Table, Text } from '@mantine/core';
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import {
  formatAgingPercent,
  formatAmount,
  formatCount,
} from '@/module/reports/domain/reportFormat';
import {
  AGING_BUCKETS,
  type AgingAmounts,
  type AgingRowsPage,
  type AgingTableFilters,
} from '@/module/reports/domain/agingReport.types';
import { AgingInvoiceRow, AgingInvoiceRows } from './AgingInvoiceRows';
import classes from '../../pages/AgingReportPage.module.css';

/** One page of the aging matrix. Totals are those of every row the filters leave. */
export function AgingReportTable({
  data,
  filters,
  expanded,
  onToggle,
  onPageChange,
}: {
  data: AgingRowsPage;
  /** The filters `data` was read with. */
  filters: AgingTableFilters;
  expanded: string[];
  onToggle: (id: string) => void;
  onPageChange: (page: number) => void;
}) {
  const { t, currentLanguage } = useTranslation('reports');
  const { kind, groupBy, search, bucket } = filters;
  const { rows, precision, pagination } = data;
  const party = kind === 'receivable' ? 'customer' : 'vendor';
  const group = groupBy === 'party' ? party : groupBy;
  const isNarrowed = Boolean(search?.trim() || bucket);
  const first = (pagination.page - 1) * pagination.limit;
  const cells = (values: AgingAmounts) => (
    <>
      {([...AGING_BUCKETS, 'total'] as const).map((key) => (
        <Table.Td
          key={key}
          ta="right"
          fw={key === 'total' ? 700 : undefined}
          c={values[key] < 0 ? 'red' : undefined}
        >
          {values[key] === 0 ? '–' : formatAmount(values[key], precision)}
        </Table.Td>
      ))}
    </>
  );

  return (
    <>
      <Box className={classes.tableScroll}>
        <Table withRowBorders={false} horizontalSpacing="sm" verticalSpacing="sm" miw={900}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t(`aging.${group}`)}</Table.Th>
              {AGING_BUCKETS.map((key) => (
                <Table.Th key={key} ta="right">
                  {t(`aging.bucket.${key}`)}
                </Table.Th>
              ))}
              <Table.Th ta="right">{t('aging.total')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => {
              if (row.invoice) {
                return (
                  <AgingInvoiceRow
                    key={row.id}
                    invoice={row.invoice}
                    precision={precision}
                    showParty
                  />
                );
              }
              const isExpanded = expanded.includes(row.id);
              const Chevron = isExpanded ? IconChevronDown : IconChevronRight;
              return (
                <Fragment key={row.id}>
                  <Table.Tr
                    className={classes.groupRow}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    aria-label={`${t('aging.details')} ${row.name}`}
                    onClick={() => onToggle(row.id)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onToggle(row.id);
                      }
                    }}
                  >
                    <Table.Td>
                      <Box className={classes.rowLabel}>
                        <Chevron size={14} aria-hidden="true" />
                        {groupBy === 'party' && row.party?.id ? (
                          <Text
                            component={Link}
                            to={routes.contacts.detail.replace(':idAccount', row.party.id)}
                            size="sm"
                            fw={600}
                            onClick={(event) => event.stopPropagation()}
                          >
                            {row.name}
                          </Text>
                        ) : (
                          <Text span size="sm" fw={600} c="primary">
                            {row.name}
                          </Text>
                        )}
                      </Box>
                      <Text size="xs" c="dimmed" pl="lg">
                        {t('aging.invoiceCount', { count: formatCount(row.invoiceCount) })}
                      </Text>
                    </Table.Td>
                    {cells(row)}
                  </Table.Tr>
                  {isExpanded && (
                    <AgingInvoiceRows filters={filters} groupId={row.id} precision={precision} />
                  )}
                </Fragment>
              );
            })}
            {rows.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={AGING_BUCKETS.length + 2} ta="center" py="xl">
                  <Text fw={600}>{isNarrowed ? t('aging.noMatch') : t('aging.empty')}</Text>
                  <Text size="sm" c="dimmed">
                    {isNarrowed ? t('aging.noMatchHint') : t('aging.emptyHint')}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
            <Table.Tr className={classes.totalRow}>
              <Table.Td fw={700}>{t('aging.total')}</Table.Td>
              {cells(data.totals)}
            </Table.Tr>
            <Table.Tr className={classes.percentRow}>
              <Table.Td>{t('aging.percentTotal')}</Table.Td>
              {([...AGING_BUCKETS, 'total'] as const).map((key) => (
                <Table.Td key={key} ta="right">
                  {formatAgingPercent(data.percentages[key], currentLanguage)}
                </Table.Td>
              ))}
            </Table.Tr>
          </Table.Tbody>
        </Table>
      </Box>
      {pagination.total > 0 && (
        <Box className={classes.pagination}>
          <Text size="xs" c="dimmed">
            {t('aging.showingRows', {
              from: formatCount(first + 1),
              to: formatCount(first + rows.length),
              total: formatCount(pagination.total),
              noun: t(`aging.noun.${group}`),
            })}
          </Text>
          {pagination.totalPages > 1 && (
            <Pagination
              total={pagination.totalPages}
              value={pagination.page}
              onChange={onPageChange}
              size="sm"
              radius="md"
              withEdges
              className={classes.paginationControls}
              aria-label={t('aging.pages')}
            />
          )}
        </Box>
      )}
    </>
  );
}
