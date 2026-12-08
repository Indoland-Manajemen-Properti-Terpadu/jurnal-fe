import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import {
  ActionIcon,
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
} from '@tabler/icons-react';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import type { PayablesAging, PayablesAgingRow } from '@/module/purchases/domain/purchaseDocuments';
import { AGING_BUCKETS } from '@/module/purchases/domain/payablesView';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { useVendorCredits } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import classes from './PayablesTable.module.css';

interface PayablesTableProps {
  data: PayablesAging | undefined;
  rows?: PayablesAgingRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  page?: number;
  pageCount?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onSelectVendor?: (vendorId: string) => void;
  isFiltered?: boolean;
}

const COLUMNS = 5 + AGING_BUCKETS.length;

const Head = ({ label, right }: { label: string; right?: boolean }) => (
  <Table.Th ta={right ? 'right' : undefined} style={{ whiteSpace: 'nowrap' }}>
    <Text size="xs" fw={700} c="dimmed" tt="uppercase">
      {label}
    </Text>
  </Table.Th>
);

const Amount = ({
  value,
  bold,
  late,
  precision,
}: {
  value: number;
  bold?: boolean;
  late?: boolean;
  precision?: number;
}) => (
  <Table.Td ta="right" style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
    <Text
      size="sm"
      fw={bold ? 700 : 400}
      c={value === 0 && !bold ? 'dimmed' : late && value > 0 ? 'red.7' : undefined}
    >
      {value === 0 && !bold ? '-' : formatAmount(value, precision)}
    </Text>
  </Table.Td>
);

const CreditAmount = ({ vendorId, precision }: { vendorId: string; precision?: number }) => {
  const { t } = useTranslation('purchases');
  const credit = useVendorCredits(vendorId);
  if (credit.isLoading) {
    return (
      <Table.Td ta="right">
        <Skeleton height={16} width={72} ml="auto" />
      </Table.Td>
    );
  }
  return (
    <Table.Td ta="right" style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
      <Text size="sm" c={credit.data ? undefined : 'dimmed'}>
        {credit.data
          ? credit.data.total === 0
            ? '–'
            : formatAmount(credit.data.total, precision)
          : t('reports.kpi.unavailable')}
      </Text>
    </Table.Td>
  );
};

/** Server aging totals stay intact; vendor selection and pagination only change the visible rows. */
export const PayablesTable = ({
  data,
  rows,
  isLoading,
  isError,
  onRetry,
  page,
  pageCount,
  total,
  onPageChange,
  onSelectVendor,
  isFiltered = false,
}: Readonly<PayablesTableProps>) => {
  const { t } = useTranslation('purchases');
  const displayRows = rows ?? data?.rows ?? [];

  const body = () => {
    if (isLoading) {
      return Array.from({ length: 4 }, (_, index) => (
        // eslint-disable-next-line react/no-array-index-key
        <Table.Tr key={`skeleton-${index}`}>
          <Table.Td colSpan={COLUMNS}>
            <Skeleton height={16} radius="sm" />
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
    if (!data || displayRows.length === 0) {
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
    return displayRows.map((row) => (
      <Table.Tr
        key={row.vendorId || row.vendorName}
        className={row.vendorId && onSelectVendor ? classes.clickableRow : undefined}
        tabIndex={row.vendorId && onSelectVendor ? 0 : undefined}
        aria-label={row.vendorName}
        onClick={() => row.vendorId && onSelectVendor?.(row.vendorId)}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (row.vendorId) onSelectVendor?.(row.vendorId);
          }
        }}
      >
        <Table.Td style={{ whiteSpace: 'nowrap' }}>
          <Text size="sm" fw={600} c="primary">
            {row.vendorName}
          </Text>
        </Table.Td>
        <Table.Td ta="right">
          <Text size="sm">{row.billCount}</Text>
        </Table.Td>
        {AGING_BUCKETS.map((key) => (
          <Amount key={key} value={row[key]} late={key !== 'current'} precision={data.precision} />
        ))}
        <Table.Td ta="right" style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
          <Text size="sm" fw={700}>
            {formatAmount(row.totalRemaining, data.precision)}
          </Text>
        </Table.Td>
        <CreditAmount vendorId={row.vendorId} precision={data.precision} />
        <Table.Td ta="right" onClick={(event) => event.stopPropagation()}>
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                color="gray"
                aria-label={t('reports.vendorActions', { name: row.vendorName })}
                disabled={!row.vendorId || !onSelectVendor}
              >
                <IconDotsVertical size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<IconFileInvoice size={16} />}
                onClick={() => row.vendorId && onSelectVendor?.(row.vendorId)}
              >
                {t('reports.viewInvoices')}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Table.Td>
      </Table.Tr>
    ));
  };

  return (
    <Stack gap="sm">
      <Paper withBorder radius="md" bg="white" p={0} style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer type="native" minWidth={1120}>
          <Table
            className={tableClasses.table}
            verticalSpacing="sm"
            horizontalSpacing="md"
            highlightOnHover
          >
            <Table.Thead bg="var(--jurnal-color-surface-hover)">
              <Table.Tr>
                <Head label={t('reports.col.vendor')} />
                <Head right label={t('reports.table.billCount')} />
                {AGING_BUCKETS.map((key) => (
                  <Head key={key} right label={t(`reports.col.${key}`)} />
                ))}
                <Head right label={t('reports.col.total')} />
                <Head right label={t('reports.table.credit')} />
                <Head right label={t('reports.actions')} />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>{body()}</Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
      {page !== undefined && pageCount && pageCount > 1 && onPageChange && (
        <Group justify="space-between" align="center">
          <Text size="xs" c="dimmed">
            {t('reports.filteredCount', {
              shown: displayRows.length,
              total: total ?? displayRows.length,
            })}
          </Text>
          <Pagination
            total={pageCount}
            value={page}
            onChange={onPageChange}
            size="sm"
            withEdges
            aria-label={t('reports.perVendor')}
          />
        </Group>
      )}
    </Stack>
  );
};
