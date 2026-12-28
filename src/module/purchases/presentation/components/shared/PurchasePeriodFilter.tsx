import { Group, Select, Text, TextInput } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { PurchasePeriodKey } from '@/module/purchases/domain/purchasePeriod';
import { PURCHASE_PERIODS } from '@/module/purchases/domain/purchasePeriod';

interface Props {
  period: PurchasePeriodKey;
  startDate: string;
  endDate: string;
  allowAll?: boolean;
  onPeriodChange: (period: PurchasePeriodKey) => void;
  onDateChange: (bound: 'startDate' | 'endDate', value: string) => void;
}

export const PurchasePeriodFilter = ({
  period,
  startDate,
  endDate,
  allowAll = true,
  onPeriodChange,
  onDateChange,
}: Readonly<Props>) => {
  const { t } = useTranslation('purchases');
  return (
    <Group gap="xs" wrap="wrap" align="center">
      <Select
        aria-label={t('period.label')}
        value={period}
        data={PURCHASE_PERIODS.filter((item) => allowAll || item !== 'all').map((value) => ({
          value,
          label: t(`period.options.${value}`),
        }))}
        onChange={(value) => value && onPeriodChange(value as PurchasePeriodKey)}
        allowDeselect={false}
        w={160}
      />
      <TextInput
        type="date"
        aria-label={t('period.from')}
        value={startDate}
        onChange={(event) => onDateChange('startDate', event.currentTarget.value)}
        w={152}
      />
      <Text size="sm" c="dimmed">
        {t('period.toSeparator')}
      </Text>
      <TextInput
        type="date"
        aria-label={t('period.to')}
        value={endDate}
        min={startDate || undefined}
        onChange={(event) => onDateChange('endDate', event.currentTarget.value)}
        w={152}
      />
    </Group>
  );
};
