import { Box, Group, Skeleton, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconClock } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { PartyBalance } from '@/module/dashboard/domain/partyBalances';
import classes from './dashboard.module.css';
import { EmptyHint } from './EmptyHint';
import { formatCount, formatIDR } from './dashboardFormat';

/** Customers or vendors with the largest open balance. */
export function TopDebtorsList({
  parties,
  loading,
  emptyText,
  unit,
  onOpen,
}: Readonly<{
  parties: PartyBalance[];
  loading?: boolean;
  emptyText: string;
  unit: string;
  onOpen: (party: PartyBalance) => void;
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

  if (parties.length === 0) return <EmptyHint text={emptyText} />;

  return (
    <Stack gap={0}>
      {parties.map((party, index) => (
        <UnstyledButton
          key={party.id || index}
          className={classes.listRow}
          py="xs"
          onClick={() => onOpen(party)}
        >
          <Group justify="space-between" gap="sm" wrap="nowrap">
            <Box style={{ minWidth: 0 }}>
              <Text size="sm" fw={600} c="dark.8" truncate>
                {party.name || t('generalCustomer')}
              </Text>
              <Text size="xs" c="dimmed">
                {formatCount(party.count, currentLanguage)} {unit}
              </Text>
            </Box>
            <Stack gap={2} align="flex-end" style={{ flexShrink: 0 }}>
              <Text size="sm" fw={600} c="dark.9" className={classes.numeric}>
                {formatIDR(party.total)}
              </Text>
              {party.overdueDays > 0 && (
                <Group gap={4} wrap="nowrap">
                  <IconClock size={13} color="var(--mantine-color-orange-6)" />
                  <Text size="xs" c="dimmed">
                    {t('overdueDays', { count: formatCount(party.overdueDays, currentLanguage) })}
                  </Text>
                </Group>
              )}
            </Stack>
          </Group>
        </UnstyledButton>
      ))}
    </Stack>
  );
}
