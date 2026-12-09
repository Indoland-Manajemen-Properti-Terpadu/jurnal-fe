import { Paper, Stack, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { TermSchedule } from '@/module/purchases/domain/procurement';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';

interface TermScheduleTableProps {
  schedule: TermSchedule | null;
  summary?: { subtotal: number; taxAmount: number; total: number };
}

/** Whether the schedule says more than "pay it all at once", which the term name already tells. */
export const hasSplitSchedule = (schedule: TermSchedule | null): schedule is TermSchedule =>
  schedule !== null && schedule.rows.some((row) => row.kind !== 'FULL');

/**
 * The payments the service planned for a quote, with its own sentence per row and a total that is
 * always 100% and the quote's total. The figures are the service's: the screen never works them out.
 */
export const TermScheduleTable = ({ schedule, summary }: Readonly<TermScheduleTableProps>) => {
  const { t } = useTranslation('purchases');
  if (!hasSplitSchedule(schedule)) return null;
  const hasAdvance = schedule.advanceAmount > 0;
  const hasWithheld = schedule.rows.some((row) => row.withheld);
  const rows = summary
    ? schedule.rows.filter((row) => row.percent > 0 || row.amount > 0 || row.withheld)
    : schedule.rows;

  return (
    <Stack gap="xs">
      <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer type="native" minWidth={520}>
          <Table
            className={tableClasses.table}
            verticalSpacing="md"
            horizontalSpacing="md"
            withRowBorders
          >
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                <Table.Th w="50%">
                  <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                    {t('procurement.detail.schedule.col.payment')}
                  </Text>
                </Table.Th>
                <Table.Th w="20%" ta="right">
                  <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                    {t('procurement.detail.schedule.col.percent')}
                  </Text>
                </Table.Th>
                <Table.Th w="30%" ta="right">
                  <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                    {t('procurement.detail.schedule.col.amount')}
                  </Text>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => (
                <Table.Tr key={`${row.kind}-${row.seq}`}>
                  <Table.Td>
                    <Text
                      size="sm"
                      c={row.withheld ? 'dimmed' : undefined}
                      fs={row.withheld ? 'italic' : undefined}
                    >
                      {row.label}
                    </Text>
                    {row.retentionAmount > 0 && (
                      <Text size="xs" c="dimmed">
                        {t('procurement.detail.schedule.heldOnTerm', {
                          amount: formatAmount(row.retentionAmount),
                        })}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm" c={row.withheld ? 'dimmed' : undefined}>
                      {row.percent}%
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm" c={row.withheld ? 'dimmed' : undefined}>
                      {formatAmount(row.amount)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
              {hasAdvance && !summary && (
                <Table.Tr key="afterAdvance">
                  <Table.Td>
                    <Text size="sm" fw={600}>
                      {t('procurement.detail.schedule.afterAdvance')}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm" fw={600}>
                      {schedule.afterAdvancePercent}%
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm" fw={600}>
                      {formatAmount(schedule.afterAdvanceAmount)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
              {!summary && (
                <Table.Tr bg="var(--jurnal-color-surface-muted)">
                  <Table.Td>
                    <Text size="sm" fw={700}>
                      {t('procurement.detail.schedule.total')}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm" fw={700}>
                      {schedule.percent}%
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm" fw={700}>
                      {formatAmount(schedule.amount)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
            {summary && (
              <Table.Tfoot>
                <Table.Tr>
                  <Table.Td colSpan={2} ta="right">
                    <Text size="sm" c="dimmed">
                      {t('procurement.detail.subtotal')}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm">{formatAmount(summary.subtotal)}</Text>
                  </Table.Td>
                </Table.Tr>
                {summary.taxAmount > 0 && (
                  <Table.Tr>
                    <Table.Td colSpan={2} ta="right">
                      <Text size="sm" c="dimmed">
                        {t('procurement.detail.taxAmount')}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      <Text size="sm">{formatAmount(summary.taxAmount)}</Text>
                    </Table.Td>
                  </Table.Tr>
                )}
                <Table.Tr bg="var(--jurnal-color-surface-muted)">
                  <Table.Td colSpan={2} ta="right">
                    <Text size="sm" fw={700}>
                      {t('procurement.detail.total')}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Text size="sm" fw={700} c="primary.8">
                      {formatAmount(summary.total)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              </Table.Tfoot>
            )}
          </Table>
        </Table.ScrollContainer>
      </Paper>
      {hasWithheld && (
        <Text size="xs" c="dimmed">
          {t('procurement.detail.schedule.withheldNote')}
        </Text>
      )}
    </Stack>
  );
};
