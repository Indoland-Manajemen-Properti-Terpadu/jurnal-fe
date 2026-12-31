import { Group, Select, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { useSalesPeriod, type SalesPeriod } from '../../hooks/useSalesPeriod';
import { PeriodDateInput } from './PeriodDateInput';

const PERIODS: SalesPeriod[] = ['month', 'lastMonth', 'quarter', 'year', 'lastYear', 'custom'];

export function SalesPeriodFilter({ allowAll = true }: Readonly<{ allowAll?: boolean }>) {
  const { t } = useTranslation('sales');
  const { period, range, setPeriod, setRange } = useSalesPeriod(allowAll);
  const options = allowAll ? [...PERIODS, 'all' as const] : PERIODS;
  const reversed = Boolean(range[0] && range[1] && range[0] > range[1]);
  return (
    <Group gap="xs" wrap="wrap" align="flex-end">
      <Select
        aria-label={t('period.label')}
        data={options.map((value) => ({ value, label: t(`period.${value}`) }))}
        value={period}
        onChange={(value) => setPeriod((value as SalesPeriod) || 'month')}
        allowDeselect={false}
        w={180}
      />
      <PeriodDateInput
        label={t('period.from')}
        value={range[0]}
        error={reversed}
        onChange={(value) => setRange([value, range[1]])}
      />
      <Text size="sm" pb={8}>
        s.d.
      </Text>
      <PeriodDateInput
        label={t('period.to')}
        value={range[1]}
        error={reversed}
        onChange={(value) => setRange([range[0], value])}
      />
      {reversed && (
        <Text size="xs" c="red" w="100%" role="alert">
          {t('period.reversed')}
        </Text>
      )}
    </Group>
  );
}
