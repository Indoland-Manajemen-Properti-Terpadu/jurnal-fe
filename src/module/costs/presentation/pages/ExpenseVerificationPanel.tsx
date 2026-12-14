import {
  Alert,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  Stack,
  Table,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { IconCheck, IconShieldCheck } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import { expenseTaxSummary } from '@/module/costs/domain/expenseTaxSummary';
import { formatExpenseAmount } from '@/module/costs/presentation/format';

interface ExpenseVerificationPanelProps {
  opened: boolean;
  expense: Expense;
  saving: boolean;
  onClose: () => void;
  onVerify: () => void;
}

export default function ExpenseVerificationPanel({
  opened,
  expense,
  saving,
  onClose,
  onVerify,
}: Readonly<ExpenseVerificationPanelProps>) {
  const { t, currentLanguage } = useTranslation('costs');
  const taxRows = expenseTaxSummary(expense);
  const missingAccount = expense.items.some(
    (item) => !item.account || (item.expensePpn && !item.expenseTaxAccount)
  );

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={760}
      padding={0}
      title={
        <Group gap="sm" wrap="nowrap" maw="calc(100% - 2rem)">
          <ThemeIcon size={40} radius="md" variant="light" color="primary">
            <IconShieldCheck size={21} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text fw={700} size="md">
              {t('detail.verifyModalTitle', { number: expense.transactionNumber })}
            </Text>
            <Text size="xs" c="dimmed" fw={400}>
              {t('detail.verifyModalDescription')}
            </Text>
          </Stack>
        </Group>
      }
      styles={{
        content: { borderRadius: 'var(--mantine-radius-lg)', overflow: 'hidden' },
        header: {
          padding: '20px 24px',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        },
        body: { padding: 0 },
      }}
    >
      <Stack gap={0}>
        <Stack p={{ base: 'md', sm: 'lg' }} gap="md">
          {missingAccount && (
            <Alert color="orange" title={t('detail.missingExpenseAccount')}>
              {t('detail.returnExpenseToComplete')}
            </Alert>
          )}
          <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
            <Table.ScrollContainer minWidth={650} type="native">
              <Table verticalSpacing="sm" horizontalSpacing="md">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t('detail.billLine')}</Table.Th>
                    <Table.Th>{t('detail.account')}</Table.Th>
                    <Table.Th ta="right">{t('detail.dpp')}</Table.Th>
                    <Table.Th ta="right">{t('detail.vatShort')}</Table.Th>
                    <Table.Th ta="right">{t('detail.pph')}</Table.Th>
                    <Table.Th ta="right">{t('detail.gross')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {expense.items.map((item) => (
                    <Table.Tr key={item.id}>
                      <Table.Td style={{ minWidth: 190 }}>
                        <Text size="sm" fw={600}>
                          {item.expenseCategoryName || item.expenseCategory}
                        </Text>
                        {item.description && (
                          <Text size="xs" c="dimmed">
                            {item.description}
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td style={{ minWidth: 205 }}>
                        {item.account
                          ? `${item.account.accountNumber} · ${item.account.name}`
                          : '—'}
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                        {formatExpenseAmount(item.amount, currentLanguage)}
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                        <Stack gap={0} align="flex-end">
                          <Text size="xs" c="dimmed">
                            {item.ppnTax?.name || 'PPN'}
                          </Text>
                          <Text size="sm">
                            {formatExpenseAmount(item.taxAmount, currentLanguage)}
                          </Text>
                        </Stack>
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                        <Stack gap={0} align="flex-end">
                          <Text size="xs" c="dimmed">
                            {item.withholdingTax?.name || 'Pajak tambahan'}
                          </Text>
                          <Text size="sm" c="red.7">
                            −{formatExpenseAmount(item.expenseWithholdingAmount, currentLanguage)}
                          </Text>
                        </Stack>
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                        {formatExpenseAmount(item.expenseGross, currentLanguage)}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>

          <Paper withBorder radius="md" p="md" bg="gray.0">
            <Stack gap="xs">
              <SummaryRow
                label={t('detail.dppExpense')}
                value={formatExpenseAmount(expense.subtotal, currentLanguage)}
              />
              {taxRows
                .filter((tax) => tax.effect === 'add')
                .map((tax) => (
                  <SummaryRow
                    key={tax.key}
                    label={tax.name}
                    value={`+${formatExpenseAmount(tax.amount, currentLanguage)}`}
                  />
                ))}
              <SummaryRow
                label={t('detail.invoiceTotal')}
                value={formatExpenseAmount(expense.total, currentLanguage)}
              />
              {taxRows
                .filter((tax) => tax.effect === 'deduct')
                .map((tax) => (
                  <SummaryRow
                    key={tax.key}
                    label={tax.name}
                    value={`−${formatExpenseAmount(tax.amount, currentLanguage)}`}
                  />
                ))}
              <SummaryRow
                label={t('detail.taxInvoiceNumber')}
                value={expense.taxInvoiceNumber || '—'}
              />
              <Divider />
              <SummaryRow
                label={t('detail.amountPaidToVendor')}
                value={formatExpenseAmount(expense.finalAmount, currentLanguage)}
                strong
              />
            </Stack>
          </Paper>
          <Text size="xs" c="dimmed">
            {t('detail.verifyReviewHint')}
          </Text>
        </Stack>

        <Box
          p={{ base: 'md', sm: 'lg' }}
          style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
        >
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={saving}>
              {t('form.cancel')}
            </Button>
            <Button
              loading={saving}
              disabled={missingAccount}
              leftSection={<IconCheck size={16} />}
              onClick={onVerify}
            >
              {t('detail.verify')}
            </Button>
          </Group>
        </Box>
      </Stack>
    </Modal>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}: Readonly<{ label: string; value: string; strong?: boolean }>) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" c={strong ? undefined : 'dimmed'} fw={strong ? 700 : undefined}>
        {label}
      </Text>
      <Text size="sm" fw={strong ? 700 : undefined} ta="right">
        {value}
      </Text>
    </Group>
  );
}
