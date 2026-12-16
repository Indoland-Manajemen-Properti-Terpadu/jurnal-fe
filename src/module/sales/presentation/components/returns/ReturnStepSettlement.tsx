import { useEffect } from 'react';
import { Alert, Group, Paper, Radio, Stack, Text, Tooltip } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { IconAlertTriangle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Sale } from '@/module/sales/domain/sale';
import { formatIDR } from '@/module/sales/domain/saleFormat';
import type { ReturnSettlement } from '@/module/sales/domain/saleReturn';
import {
  availableReturnSettlement,
  canReduceInvoice,
  canUseCustomerCredit,
  splitReturn,
  type ReturnEstimate,
  type ReturnFormValues,
} from '@/module/sales/domain/saleReturnForm';

interface ReturnStepSettlementProps {
  form: UseFormReturnType<ReturnFormValues>;
  sale: Sale;
  estimate: ReturnEstimate;
}

const Row = ({ label, value }: { label: string; value: number }) => (
  <Group justify="space-between">
    <Text size="sm">{label}</Text>
    <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {formatIDR(value)}
    </Text>
  </Group>
);

/** Step 3: reduce the invoice or keep it as credit, with how the value is shared. */
export function ReturnStepSettlement({
  form,
  sale,
  estimate,
}: Readonly<ReturnStepSettlementProps>) {
  const { t } = useTranslation('salesReturns');
  const creditAllowed = canUseCustomerCredit(sale);
  const reduceAllowed = canReduceInvoice(sale);
  const settlement = availableReturnSettlement(sale, form.values.settlement);
  const disabled = (value: ReturnSettlement) =>
    value === 'CUSTOMER_CREDIT' ? !creditAllowed : !reduceAllowed;
  const reason = (value: ReturnSettlement) =>
    t(
      value === 'CUSTOMER_CREDIT'
        ? 'settlement.creditDisabledUnpaid'
        : 'settlement.reduceDisabledNoBalance'
    );
  const split = splitReturn(estimate.total, sale.remainingAmount, settlement);
  const { setFieldValue } = form;
  useEffect(() => {
    if (form.values.settlement !== settlement) {
      setFieldValue('settlement', settlement);
    }
  }, [settlement, form.values.settlement, setFieldValue]);

  return (
    <Stack gap="md">
      <Radio.Group
        label={t('form.settlement')}
        withAsterisk
        value={settlement}
        onChange={(value) => form.setFieldValue('settlement', value as ReturnSettlement)}
      >
        <Stack gap="xs" mt="xs">
          {(['REDUCE_INVOICE', 'CUSTOMER_CREDIT'] as const).map((value) => (
            <Tooltip
              key={value}
              label={reason(value)}
              disabled={!disabled(value)}
              withArrow
              events={{ hover: true, focus: true, touch: false }}
            >
              <Paper
                tabIndex={disabled(value) ? 0 : undefined}
                aria-label={disabled(value) ? reason(value) : undefined}
                withBorder
                radius="md"
                p="sm"
                style={{ opacity: disabled(value) ? 0.6 : 1 }}
              >
                <Radio
                  disabled={disabled(value)}
                  styles={{ label: { fontWeight: 600 } }}
                  value={value}
                  label={t(`settlement.${value}`)}
                  description={t(`settlement.${value}_HINT`)}
                />
              </Paper>
            </Tooltip>
          ))}
        </Stack>
      </Radio.Group>
      <Paper radius="md" p="md" bg="gray.0">
        <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="xs">
          {t('form.split.title')}
        </Text>
        <Stack gap={6}>
          <Row
            label={t('form.split.reducesInvoice', { invoice: sale.transactionNumber })}
            value={split.reducesInvoice}
          />
          <Row label={t('form.split.becomesCredit')} value={split.becomesCredit} />
          <Text size="xs" c="dimmed" mt={4}>
            {t('form.split.balanceAfter', { amount: formatIDR(sale.remainingAmount) })}
          </Text>
        </Stack>
      </Paper>
      <Alert color="gray" variant="light" radius="md" icon={<IconAlertTriangle size={18} />}>
        {t('form.split.issueHint')}
      </Alert>
    </Stack>
  );
}
