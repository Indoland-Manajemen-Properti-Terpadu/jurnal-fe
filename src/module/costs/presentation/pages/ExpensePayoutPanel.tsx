import { Box, Group, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconCalculator } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import { formatExpenseAmount } from '@/module/costs/presentation/format';

export default function ExpensePayoutPanel({ expense }: Readonly<{ expense: Expense }>) {
  const { t, currentLanguage } = useTranslation('costs');

  return (
    <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
      <Box
        p={{ base: 'md', sm: 'lg' }}
        style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
      >
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <ThemeIcon
            size={34}
            radius="md"
            variant="light"
            color="primary"
            style={{ flexShrink: 0 }}
          >
            <IconCalculator size={18} />
          </ThemeIcon>
          <div>
            <Text fw={700} size="sm">
              {t('detail.summary')}
            </Text>
            <Text size="xs" c="dimmed" mt={2}>
              {t('detail.summaryDescription')}
            </Text>
          </div>
        </Group>
      </Box>
      <Stack gap="sm" p={{ base: 'md', sm: 'lg' }}>
        <AmountRow
          label={t('detail.invoiceTotal')}
          value={expense.total}
          language={currentLanguage}
        />
        <AmountRow
          label={t('detail.summaryDpp')}
          value={expense.subtotal}
          language={currentLanguage}
        />
        {expense.taxAmount > 0 && (
          <AmountRow label={t('detail.vat')} value={expense.taxAmount} language={currentLanguage} />
        )}
        {expense.withholdingAmount > 0 && (
          <AmountRow
            label={t('detail.pph')}
            value={-expense.withholdingAmount}
            language={currentLanguage}
          />
        )}
        <AmountRow
          label={t('detail.payableToVendor')}
          value={expense.finalAmount}
          language={currentLanguage}
          emphasized
        />
        <AmountRow
          label={t('detail.paidAmount')}
          value={expense.paidAmount}
          language={currentLanguage}
        />
      </Stack>
      <Group
        justify="space-between"
        gap="md"
        wrap="nowrap"
        px={{ base: 'md', sm: 'lg' }}
        py="md"
        style={{ background: 'var(--mantine-color-primary-light)' }}
      >
        <Text size="sm" fw={700} c="primary">
          {t('detail.remaining')}
        </Text>
        <Text size="md" fw={800} c="primary" ta="right" style={{ whiteSpace: 'nowrap' }}>
          {formatExpenseAmount(expense.remainingAmount, currentLanguage)}
        </Text>
      </Group>
    </Paper>
  );
}

function AmountRow({
  label,
  value,
  language,
  emphasized = false,
}: Readonly<{
  label: string;
  value: number;
  language: string;
  emphasized?: boolean;
}>) {
  return (
    <Group justify="space-between" gap="md" wrap="nowrap">
      <Text size="sm" c={emphasized ? undefined : 'dimmed'} fw={emphasized ? 600 : 400}>
        {label}
      </Text>
      <Text size="sm" fw={emphasized ? 700 : 500} ta="right" style={{ whiteSpace: 'nowrap' }}>
        {formatExpenseAmount(value, language)}
      </Text>
    </Group>
  );
}
