import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { Badge, Group, Pagination, Paper, Skeleton, Stack, Table, Text } from '@mantine/core';
import { IconAlertCircle, IconCircleCheck } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import type { RetentionRow } from '@/module/purchases/domain/retention';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';
import { routes } from '@/router/routes';

interface PayablesRetentionTableProps {
  rows: RetentionRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  canReadOrders: boolean;
  page?: number;
  pageCount?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  isFiltered?: boolean;
}

const COLUMNS = 7;

export const PayablesRetentionTable = ({
  rows,
  isLoading,
  isError,
  onRetry,
  canReadOrders,
  page,
  pageCount,
  total,
  onPageChange,
  isFiltered = false,
}: Readonly<PayablesRetentionTableProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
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
    if (rows.length === 0) {
      return (
        <Table.Tr>
          <Table.Td colSpan={COLUMNS} p={0}>
            <EmptyState
              icon={<IconCircleCheck size={32} stroke={1.6} />}
              title={t(isFiltered ? 'reports.searchEmptyTitle' : 'reports.retentionEmptyTitle')}
              description={t(
                isFiltered ? 'reports.searchEmptyDescription' : 'reports.retentionEmptyDescription'
              )}
            />
          </Table.Td>
        </Table.Tr>
      );
    }
    return rows.map((row) => {
      const stateKey =
        row.state === 'HELD'
          ? 'held'
          : row.state === 'RELEASABLE'
            ? 'releasable'
            : row.state === 'RELEASED'
              ? 'released'
              : 'none';
      const stateLabel =
        currentLanguage === 'id' && row.stateLabel
          ? row.stateLabel
          : t(`reports.retentionState.${stateKey}`);
      return (
        <Table.Tr key={row.purchaseOrderId}>
          <Table.Td style={{ whiteSpace: 'nowrap' }}>
            {canReadOrders ? (
              <Link to={routes.purchases.orderDetail.replace(':id', row.purchaseOrderId)}>
                {row.number}
              </Link>
            ) : (
              <Text size="sm" fw={600}>
                {row.number}
              </Text>
            )}
          </Table.Td>
          <Table.Td>
            <Text size="sm">{row.vendorName || '—'}</Text>
          </Table.Td>
          <Table.Td style={{ whiteSpace: 'nowrap' }}>
            <Text size="sm">
              {row.releasableFrom ? formatDay(row.releasableFrom, currentLanguage) : '—'}
            </Text>
          </Table.Td>
          <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
            <Text size="sm">{formatAmount(row.held)}</Text>
          </Table.Td>
          <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
            <Text size="sm">{formatAmount(row.released)}</Text>
          </Table.Td>
          <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
            <Text size="sm" fw={700}>
              {formatAmount(row.balance)}
            </Text>
          </Table.Td>
          <Table.Td style={{ whiteSpace: 'nowrap' }}>
            <Badge variant="light" color={row.state === 'RELEASABLE' ? 'teal' : undefined}>
              {stateLabel}
            </Badge>
          </Table.Td>
        </Table.Tr>
      );
    });
  };

  return (
    <Stack gap="sm">
      <Paper withBorder radius="md" bg="white" p={0} style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer type="native" minWidth={980}>
          <Table
            className={tableClasses.table}
            verticalSpacing="sm"
            horizontalSpacing="md"
            highlightOnHover
          >
            <Table.Thead bg="var(--jurnal-color-surface-hover)">
              <Table.Tr>
                <Table.Th>{t('reports.table.order')}</Table.Th>
                <Table.Th>{t('reports.col.vendor')}</Table.Th>
                <Table.Th>{t('reports.table.maintenance')}</Table.Th>
                <Table.Th ta="right">{t('reports.table.held')}</Table.Th>
                <Table.Th ta="right">{t('reports.table.released')}</Table.Th>
                <Table.Th ta="right">{t('reports.table.balance')}</Table.Th>
                <Table.Th>{t('reports.table.state')}</Table.Th>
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
            aria-label={t('reports.tabs.retention')}
          />
        </Group>
      )}
    </Stack>
  );
};
