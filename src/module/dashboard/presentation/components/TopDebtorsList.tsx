import { Box, Group, ScrollArea, Skeleton, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconClock } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { TopDebtor } from '@/module/dashboard/domain/dashboardMetrics';
import classes from './dashboard.module.css';
import { EmptyHint } from './EmptyHint';
import { formatDate, formatIDR } from './dashboardFormat';

/* ---------- Top Debtors (Pelanggan Piutang Terbesar) ---------- */

export function TopDebtorsList({
  debtors,
  loading,
  onOpenDebtor,
}: Readonly<{
  debtors: TopDebtor[];
  loading?: boolean;
  onOpenDebtor?: (d: TopDebtor) => void;
}>) {
  const { t, currentLanguage } = useTranslation('dashboard');

  if (loading) {
    return (
      <Stack gap="xs">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={52} radius="md" />
        ))}
      </Stack>
    );
  }

  if (debtors.length === 0) {
    return <EmptyHint text={t('debtorsEmpty')} />;
  }

  return (
    <ScrollArea.Autosize mah={360} type="auto">
      <Stack gap={0}>
        {debtors.map((d) => (
          <UnstyledButton
            key={d.customerName}
            className={classes.rowHover}
            p="xs"
            onClick={() => onOpenDebtor?.(d)}
          >
            <Group justify="space-between" wrap="wrap">
              <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                <Box style={{ minWidth: 0 }}>
                  <Text size="sm" fw={600} c="dark.8" truncate>
                    {d.customerName}
                  </Text>
                  <Group gap={6}>
                    <Text size="xs" c="dimmed">
                      {d.invoiceCount} {t('invoiceUnit')}
                    </Text>
                    {d.oldestDueDate && (
                      <Text size="xs" c="dimmed">
                        · {t('dueDateLabel')} {formatDate(d.oldestDueDate, currentLanguage)}
                      </Text>
                    )}
                  </Group>
                </Box>
              </Group>

              <Stack gap={2} align="flex-end" style={{ flexShrink: 0 }}>
                <Text size="sm" fw={600} c="dark.9">
                  {formatIDR(d.totalOutstanding)}
                </Text>
                {d.isOverdue && (
                  <Group gap={4}>
                    <IconClock size={13} color="var(--mantine-color-orange-6)" />
                    <Text size="xs" c="dimmed">
                      {t('overdueBadge')}
                    </Text>
                  </Group>
                )}
              </Stack>
            </Group>
          </UnstyledButton>
        ))}
      </Stack>
    </ScrollArea.Autosize>
  );
}
