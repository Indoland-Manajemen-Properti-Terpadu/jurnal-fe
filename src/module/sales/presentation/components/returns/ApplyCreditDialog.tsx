import { useState } from 'react';
import { Button, Group, Paper, Stack, Text, TextInput, Textarea } from '@mantine/core';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import { formatIDR } from '@/module/sales/domain/saleFormat';
import type { SaleReturn } from '@/module/sales/domain/saleReturn';
import type { ApplyCreditInput } from '@/module/sales/infrastructure/saleReturnPayloads';

interface ApplyCreditDialogProps {
  ret: SaleReturn;
  invoice: { id: string; transactionNumber: string; remainingAmount: number; finalAmount: number };
  loading?: boolean;
  onClose: () => void;
  onSubmit: (input: ApplyCreditInput) => void;
}

const today = () => new Date().toLocaleDateString('en-CA');

/** Pays another unpaid invoice of the same customer with what is left of the return's credit. */
export function ApplyCreditDialog({
  ret,
  invoice,
  loading,
  onClose,
  onSubmit,
}: Readonly<ApplyCreditDialogProps>) {
  const { t } = useTranslation('salesReturns');
  const [amount, setAmount] = useState<number | ''>(
    Math.min(ret.creditRemaining, invoice.remainingAmount)
  );
  const [date, setDate] = useState(today());
  const [memo, setMemo] = useState('');
  const max = Math.min(ret.creditRemaining, invoice.remainingAmount);
  const value = typeof amount === 'number' ? amount : 0;
  const returnDay = (ret.transactionDate ?? '').slice(0, 10);

  let error: string | undefined;
  if (value > max) error = t('validation.amountOver');
  let dateError: string | undefined;
  if (returnDay && date && date < returnDay) dateError = t('validation.dateBeforeReturn');
  const ready = value > 0 && !error && Boolean(date) && !dateError;

  return (
    <ModalFrame
      opened
      onClose={onClose}
      title={t('apply.title', { number: ret.transactionNumber })}
      description={t('apply.intro', { credit: formatIDR(ret.creditRemaining) })}
      footer={
        <>
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t('apply.cancel')}
          </Button>
          <Button
            color="primary"
            loading={loading}
            disabled={!ready}
            onClick={() => onSubmit({ sale: invoice.id, amount: value, appliedAt: date, memo })}
          >
            {t('apply.submit')}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <Text size="sm" fw={700}>
          {invoice.transactionNumber}
        </Text>
        <Text size="sm" c="dimmed">
          {t('apply.invoiceSummary', {
            total: formatIDR(invoice.finalAmount),
            remaining: formatIDR(invoice.remainingAmount),
          })}
        </Text>
      </Stack>
      <NumberInput
        label={t('apply.amount')}
        description={t('apply.amountHint')}
        inputWrapperOrder={['label', 'input', 'description', 'error']}
        min={0}
        decimalScale={2}
        thousandSeparator="."
        decimalSeparator=","
        value={amount}
        onChange={(next) => setAmount(typeof next === 'number' ? next : '')}
        error={error}
      />
      <TextInput
        type="date"
        label={t('apply.date')}
        value={date}
        onChange={(event) => setDate(event.currentTarget.value)}
        error={dateError}
      />
      <Textarea
        label={t('apply.memo')}
        value={memo}
        onChange={(event) => setMemo(event.currentTarget.value)}
        minRows={2}
      />
      <Paper bg="gray.0" p="md" radius="md">
        <Stack gap="xs">
          <Group justify="space-between">
            <Text size="sm">{t('apply.balanceBefore')}</Text>
            <Text size="sm" fw={600}>
              {formatIDR(invoice.remainingAmount)}
            </Text>
          </Group>
          <Group justify="space-between">
            <Text size="sm">{t('apply.creditUsed')}</Text>
            <Text size="sm" fw={600}>
              {formatIDR(value)}
            </Text>
          </Group>
          <Group justify="space-between">
            <Text size="sm" fw={700}>
              {t('apply.balanceAfter')}
            </Text>
            <Text size="sm" fw={700}>
              {formatIDR(Math.max(0, invoice.remainingAmount - value))}
            </Text>
          </Group>
        </Stack>
      </Paper>
    </ModalFrame>
  );
}
