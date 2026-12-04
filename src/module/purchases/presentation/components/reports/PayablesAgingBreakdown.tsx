import { Group, Progress, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconChartBar } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { bucketShares, type AgingBucketKey } from '@/module/purchases/domain/payablesView';
import type { PayablesAging } from '@/module/purchases/domain/purchaseDocuments';
import type { PayablesAgeFilter } from '@/module/purchases/domain/payablesReport';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import classes from './PayablesAgingBreakdown.module.css';

interface PayablesAgingBreakdownProps {
  totals: PayablesAging['totals'];
  precision?: number;
  activeAge: PayablesAgeFilter;
  onSelect: (age: AgingBucketKey) => void;
}

/** Five server-provided buckets remain visible and act as filters for both detail tables. */
export const PayablesAgingBreakdown = ({
  totals,
  precision,
  activeAge,
  onSelect,
}: Readonly<PayablesAgingBreakdownProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const percent = new Intl.NumberFormat(currentLanguage, {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  return (
    <SectionCard icon={IconChartBar} title={t('reports.agingTitle')}>
      <Stack gap="xs">
        {bucketShares(totals).map(({ key, amount, share }) => (
          <UnstyledButton
            key={key}
            type="button"
            className={classes.row}
            aria-pressed={activeAge === key}
            onClick={() => onSelect(key)}
          >
            <Group justify="space-between" wrap="nowrap" gap="md">
              <Text size="sm" fw={activeAge === key ? 700 : 500}>
                {t(`reports.col.${key}`)}
              </Text>
              <Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatAmount(amount, precision)}
              </Text>
            </Group>
            <Group gap="sm" mt={6} wrap="nowrap">
              <Progress
                value={share * 100}
                size="xs"
                color="primary"
                aria-hidden="true"
                style={{ flex: 1 }}
              />
              <Text size="xs" c="dimmed" w={44} ta="right">
                {percent.format(share)}
              </Text>
            </Group>
          </UnstyledButton>
        ))}
      </Stack>
    </SectionCard>
  );
};
