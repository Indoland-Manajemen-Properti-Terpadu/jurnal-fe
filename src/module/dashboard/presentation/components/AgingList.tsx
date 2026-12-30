import { Box, Group, RingProgress, Skeleton, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { getAgingTotals, ringShares, shareLabel } from '@/module/dashboard/domain/dashboardTotals';
import type { AgingBucket } from '@/module/dashboard/domain/dashboardTypes';
import { formatCount, formatIDR } from './dashboardFormat';
import { tones } from './dashboardTones';

const colors = [tones.neutral, tones.caution, tones.warning, tones.danger];

export function AgingList({
  buckets,
  loading,
}: Readonly<{ buckets: AgingBucket[]; loading?: boolean }>) {
  const { t, currentLanguage } = useTranslation('dashboard');
  if (loading) return <Skeleton h={280} radius="md" />;
  const { amount: total, count } = getAgingTotals(buckets);
  const widths = ringShares(buckets.map((bucket) => bucket.amount));
  const sections = buckets.map((_, index) => ({
    value: widths[index],
    color: colors[index],
  }));
  return (
    <Stack gap="md">
      <Group gap="md" wrap="nowrap">
        <RingProgress
          aria-label={`${count} ${t('invoiceUnit')}`}
          role="img"
          size={104}
          thickness={11}
          sections={sections}
          label={
            <Text ta="center" size="lg" fw={600}>
              {formatCount(count, currentLanguage)}
              <Text component="span" display="block" size="xs" c="dimmed">
                {t('invoiceUnit')}
              </Text>
            </Text>
          }
        />
        <Box>
          <Text size="xs" c="dimmed">
            {t('agingTotalLabel')}
          </Text>
          <Text size="lg" fw={600}>
            {formatIDR(total)}
          </Text>
        </Box>
      </Group>
      {buckets.map((bucket, index) => (
        <Group key={bucket.key} gap="xs" wrap="nowrap">
          <Box
            w={9}
            h={9}
            bg={sections[index].color}
            style={{ borderRadius: '50%', flexShrink: 0 }}
          />
          <Box flex={1}>
            <Text size="xs" c="dimmed">
              {bucket.label}
            </Text>
            <Text size="sm" fw={500}>
              {formatIDR(bucket.amount)}
            </Text>
          </Box>
          <Box ta="right">
            <Text size="xs" c="dimmed">
              {formatCount(bucket.count, currentLanguage)} {t('invoiceUnit')}
            </Text>
            <Text size="sm" fw={500}>
              {shareLabel(bucket.amount, total)}
            </Text>
          </Box>
        </Group>
      ))}
    </Stack>
  );
}
