import { Box, Group, Progress, Skeleton, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { formatIDR } from './dashboardFormat';
import { signTone, tones } from './dashboardTones';
import styles from './Details.module.css';

type BalancePositionProps = {
  hasData: boolean;
  loading: boolean;
  isBalanced: boolean;
  assets: number;
  liabilities: number;
  equity: number;
  liabilityRatio: number;
  equityRatio: number;
  workingCapital: number;
  currentAssets?: number;
  currentLiabilities?: number;
};

export function BalancePosition({
  hasData,
  loading,
  isBalanced,
  assets,
  liabilities,
  equity,
  liabilityRatio,
  equityRatio,
  workingCapital,
  currentAssets,
  currentLiabilities,
}: Readonly<BalancePositionProps>) {
  const { t, currentLanguage } = useTranslation('dashboard');
  if (loading) return <Skeleton h={240} radius="md" />;
  if (!hasData) {
    return (
      <Text c="dimmed" size="sm">
        {t('balanceUnavailable')}
      </Text>
    );
  }
  const canShowShares = isBalanced && assets > 0 && liabilities >= 0 && equity >= 0;

  const pct = new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    maximumFractionDigits: 1,
    style: 'percent',
  });
  return (
    <Stack gap="md">
      <Group justify="space-between" gap="xs">
        <Box>
          <Text size="xs" c="dimmed">
            {t('totalAssets')}
          </Text>
          <Text size="xl" fw={700} className={styles.money}>
            {formatIDR(assets)}
          </Text>
        </Box>
        <Text size="xs" fw={500} c={isBalanced ? 'dimmed' : 'orange.9'}>
          {t(isBalanced ? 'equationBalanced' : 'equationUnbalanced')}
        </Text>
      </Group>
      <Stack gap="xs">
        {canShowShares && (
          <Progress.Root size={10} radius="sm" aria-label={t('fundingLabel')}>
            <Progress.Section
              value={liabilityRatio}
              color={tones.warning}
              aria-label={t('totalLiabilities')}
            />
            <Progress.Section
              value={equityRatio}
              color={tones.neutral}
              aria-label={t('totalEquity')}
            />
          </Progress.Root>
        )}
        {[
          {
            label: t('totalLiabilities'),
            amount: liabilities,
            share: liabilityRatio,
            color: tones.warning,
          },
          { label: t('totalEquity'), amount: equity, share: equityRatio, color: tones.neutral },
        ].map((item) => (
          <Group key={item.label} justify="space-between" gap="xs">
            <Group gap="xs">
              {canShowShares && <Box w={10} h={10} bg={item.color} style={{ borderRadius: 3 }} />}
              <Text size="sm">{item.label}</Text>
              {canShowShares && (
                <Text size="xs" c="dimmed">
                  {pct.format(item.share / 100)}
                </Text>
              )}
            </Group>
            <Text size="sm" fw={600} className={styles.money}>
              {formatIDR(item.amount)}
            </Text>
          </Group>
        ))}
      </Stack>
      <Box className={styles.capital}>
        {currentAssets !== undefined && currentLiabilities !== undefined && (
          <>
            {[
              [t('sliceCurrentAssets'), formatIDR(currentAssets)],
              [t('currentLiabilities'), formatIDR(currentLiabilities)],
            ].map(([label, value]) => (
              <Group key={label} justify="space-between" gap="xs" mb="xs">
                <Text size="sm" c="dimmed">
                  {label}
                </Text>
                <Text size="sm" className={styles.money}>
                  {value}
                </Text>
              </Group>
            ))}
          </>
        )}
        <Group justify="space-between" gap="xs" className={styles.capitalTotal}>
          <Text fw={600} size="sm">
            {t('netWorkingCapital')}
          </Text>
          <Text fw={700} c={signTone(workingCapital)} className={styles.money}>
            {formatIDR(workingCapital)}
          </Text>
        </Group>
      </Box>
    </Stack>
  );
}
