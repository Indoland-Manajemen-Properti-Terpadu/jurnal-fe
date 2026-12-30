import { Box, Group, Skeleton, Stack, Text, ThemeIcon, UnstyledButton } from '@mantine/core';
import { IconFilePlus } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { getInvoiceState } from '@/module/dashboard/domain/invoiceState';
import type { SaleSummary } from '@/module/dashboard/domain/dashboardTypes';
import classes from './dashboard.module.css';
import { EmptyHint } from './EmptyHint';
import { formatDate, formatIDR } from './dashboardFormat';

/* ---------- Recent Invoices ---------- */

export function RecentInvoices({
  items,
  expanded,
  mode,
  loading,
  onOpen,
}: Readonly<{
  items: SaleSummary[];
  expanded?: boolean;
  mode?: 'remaining' | 'net' | 'total';
  loading?: boolean;
  onOpen?: (s: SaleSummary) => void;
}>) {
  const { t, currentLanguage } = useTranslation('dashboard');

  if (loading) {
    return (
      <Stack gap="xs">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={48} radius="md" />
        ))}
      </Stack>
    );
  }
  if (items.length === 0) return <EmptyHint text={t('invoicesEmpty')} />;
  return (
    <Stack gap={0}>
      {items.map((s) => (
        <UnstyledButton
          key={s.id}
          className={expanded ? classes.rowHover : classes.listRow}
          py="xs"
          px={expanded ? 'xs' : undefined}
          onClick={() => onOpen?.(s)}
        >
          <Group justify="space-between" gap="xs" wrap="nowrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon variant="light" color="primary" radius="md" size={34}>
                <IconFilePlus size={17} />
              </ThemeIcon>
              <Box style={{ minWidth: 0 }}>
                <Text size="sm" fw={600} c="dark.8" truncate>
                  {s.customerName || t('generalCustomer')}
                </Text>
                <Text size="xs" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                  {s.transactionNumber} ·{' '}
                  <span style={{ display: 'inline-block' }}>
                    {mode === 'remaining' && `${t('dueDateLabel')} `}
                    {formatDate(
                      mode === 'remaining' ? s.dueDate : s.transactionDate,
                      currentLanguage
                    )}
                  </span>
                </Text>
              </Box>
            </Group>
            <Stack gap={2} align="flex-end" style={{ flexShrink: 0 }}>
              <Text size="sm" fw={700} c="dark.9">
                {formatIDR(
                  mode === 'remaining'
                    ? s.remainingAmount
                    : mode === 'net'
                      ? (s.netSales ?? s.finalAmount)
                      : s.finalAmount
                )}
              </Text>
              <Text size="xs" c="dimmed">
                {mode === 'remaining'
                  ? t('remaining')
                  : mode === 'net'
                    ? t('net')
                    : t(`invoiceState.${getInvoiceState(s)}`)}
              </Text>
            </Stack>
          </Group>
        </UnstyledButton>
      ))}
    </Stack>
  );
}
