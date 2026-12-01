import {
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  Text,
  Textarea,
  TextInput,
  ThemeIcon,
} from '@mantine/core';
import { IconCheck, IconShieldCheck } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  expenseCategoryLabel,
  type Expense,
  type ExpensePphType,
  type ExpenseVerificationPreview,
} from '@/module/costs/domain/expense';
import { formatExpenseAmount } from '@/module/costs/presentation/format';

export interface VerifyLine {
  account: string;
  ppn: boolean;
}

interface ExpenseVerificationPanelProps {
  opened: boolean;
  expense: Expense;
  lines: VerifyLine[];
  accountOptions: Array<{ value: string; label: string }>;
  pphType: ExpensePphType;
  taxInvoiceNumber: string;
  preview?: ExpenseVerificationPreview;
  note: string;
  saving: boolean;
  onClose: () => void;
  onLineChange: (index: number, patch: Partial<VerifyLine>) => void;
  onPphChange: (value: ExpensePphType) => void;
  onTaxInvoiceChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onVerify: () => void;
  onReturn: () => void;
}

export default function ExpenseVerificationPanel({
  opened,
  expense,
  lines,
  accountOptions,
  pphType,
  taxInvoiceNumber,
  preview,
  note,
  saving,
  onClose,
  onLineChange,
  onPphChange,
  onTaxInvoiceChange,
  onNoteChange,
  onVerify,
  onReturn,
}: Readonly<ExpenseVerificationPanelProps>) {
  const { t, currentLanguage } = useTranslation('costs');
  const hasPpn = lines.some((line) => line.ppn);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={950}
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
          <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
            <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('detail.billLine')}</Table.Th>
                  <Table.Th>{t('detail.account')}</Table.Th>
                  <Table.Th style={{ width: 130 }}>{t('detail.ppnRate')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {expense.items.map((item, index) => (
                  <Table.Tr key={item.id}>
                    <Table.Td style={{ minWidth: 250 }}>
                      <Text size="sm" fw={600}>
                        {item.description ||
                          expenseCategoryLabel(item.expenseCategory, currentLanguage)}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {expenseCategoryLabel(item.expenseCategory, currentLanguage)} ·{' '}
                        {formatExpenseAmount(item.expenseGross, currentLanguage)}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ minWidth: 260 }}>
                      <Select
                        aria-label={t('detail.account')}
                        searchable
                        data={accountOptions}
                        value={lines[index]?.account || null}
                        onChange={(account) => onLineChange(index, { account: account ?? '' })}
                      />
                    </Table.Td>
                    <Table.Td>
                      <Stack gap={2} align="flex-start">
                        <Switch
                          aria-label={`${t('detail.ppnIncluded')} ${index + 1}`}
                          checked={Boolean(lines[index]?.ppn)}
                          onChange={(event) =>
                            onLineChange(index, { ppn: event.currentTarget.checked })
                          }
                        />
                        <Text size="xs" c="dimmed">
                          {lines[index]?.ppn ? t('detail.ppnYes') : t('detail.ppnNo')}
                        </Text>
                      </Stack>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <Group grow align="flex-start">
            <Select
              label={t('detail.pphType')}
              data={[
                { value: 'none', label: t('detail.pphNone') },
                { value: 'pph23', label: t('detail.pph23') },
                { value: 'pph21', label: t('detail.pph21') },
              ]}
              value={pphType}
              onChange={(value) => onPphChange((value as ExpensePphType) || 'none')}
            />
            <TextInput
              label={t('detail.taxInvoiceNumber')}
              placeholder={hasPpn ? t('detail.taxInvoicePlaceholder') : t('detail.noPpn')}
              value={taxInvoiceNumber}
              disabled={!hasPpn}
              onChange={(event) => onTaxInvoiceChange(event.currentTarget.value)}
            />
          </Group>

          {preview && (
            <Paper withBorder radius="md" p="md" bg="gray.0">
              <Stack gap="xs">
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">
                    {t('detail.dppExpense')}
                  </Text>
                  <Text size="sm">{formatExpenseAmount(preview.subtotal, currentLanguage)}</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">
                    {t('detail.inputVat')}
                  </Text>
                  <Text size="sm">{formatExpenseAmount(preview.taxAmount, currentLanguage)}</Text>
                </Group>
                {preview.withholdingAmount > 0 && (
                  <Group justify="space-between">
                    <Text size="sm" c="dimmed">
                      {t('detail.pph')}
                    </Text>
                    <Text size="sm">
                      -{formatExpenseAmount(preview.withholdingAmount, currentLanguage)}
                    </Text>
                  </Group>
                )}
                <Divider />
                <Group justify="space-between">
                  <Text size="sm" fw={700}>
                    {t('detail.amountPaidToVendor')}
                  </Text>
                  <Text size="sm" fw={700}>
                    {formatExpenseAmount(preview.finalAmount, currentLanguage)}
                  </Text>
                </Group>
              </Stack>
            </Paper>
          )}

          <Textarea
            label={t('detail.verificationNote')}
            value={note}
            onChange={(event) => onNoteChange(event.currentTarget.value)}
            minRows={2}
          />
        </Stack>

        <Box
          p={{ base: 'md', sm: 'lg' }}
          style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
        >
          <Group justify="space-between">
            <Button variant="default" onClick={onReturn} disabled={saving}>
              {t('detail.return')}
            </Button>
            <Group>
              <Button variant="default" onClick={onClose} disabled={saving}>
                {t('common.cancel')}
              </Button>
              <Button loading={saving} leftSection={<IconCheck size={16} />} onClick={onVerify}>
                {t('detail.verify')}
              </Button>
            </Group>
          </Group>
        </Box>
      </Stack>
    </Modal>
  );
}
