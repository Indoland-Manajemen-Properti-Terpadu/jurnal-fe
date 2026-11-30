import { Alert, NumberInput, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { compareInvoiceTotal } from '@/module/purchases/domain/purchasePriceChanges';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface BillInvoiceTotalCheckProps {
  value: number | '';
  expectedTotal: number | null;
  precision: number;
  onChange: (value: number | '') => void;
}

/** An optional check against the latest bill total; it does not change the bill calculation. */
export const BillInvoiceTotalCheck = ({
  value,
  expectedTotal,
  precision,
  onChange,
}: Readonly<BillInvoiceTotalCheckProps>) => {
  const { t } = useTranslation('purchases');
  const matches =
    expectedTotal === null ? null : compareInvoiceTotal(value, expectedTotal, precision);
  const difference =
    typeof value === 'number' && expectedTotal !== null
      ? formatAmount(Math.abs(value - expectedTotal))
      : '';

  return (
    <Stack gap="xs">
      <NumberInput
        label={t('bills.wizard.totalCheck.title')}
        description={t('bills.wizard.totalCheck.hint')}
        aria-label={t('bills.wizard.totalCheck.title')}
        prefix="Rp "
        min={0}
        allowNegative={false}
        decimalScale={2}
        thousandSeparator="."
        decimalSeparator=","
        hideControls
        radius="md"
        value={value}
        onChange={(next) => onChange(next === '' ? '' : Number(next))}
      />
      {matches === true && (
        <Text size="sm" c="green.8" role="status" aria-live="polite">
          <IconCheck size={16} aria-hidden="true" /> {t('bills.wizard.totalCheck.match')}
        </Text>
      )}
      {matches === false && expectedTotal !== null && (
        <Alert
          color="yellow"
          variant="light"
          radius="md"
          icon={<IconAlertTriangle size={18} />}
          role="alert"
        >
          {t(
            typeof value === 'number' && value > expectedTotal
              ? 'bills.wizard.totalCheck.greater'
              : 'bills.wizard.totalCheck.less',
            { difference, expected: formatAmount(expectedTotal) }
          )}
        </Alert>
      )}
    </Stack>
  );
};
