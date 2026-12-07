import {
  Alert,
  Button,
  Divider,
  Grid,
  Group,
  Loader,
  Paper,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { IconCalculator, IconRefresh } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  ExpenseDraftInput,
  ExpenseDraftPreview,
  ExpensePphType,
} from '@/module/costs/domain/expense';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';

interface ExpenseTaxSectionProps {
  lines: ExpenseDraftInput['lines'];
  accountOptions: Array<{ value: string; label: string }>;
  accountLoading: boolean;
  accountError: boolean;
  hasAccountErrors: boolean;
  pphType: ExpensePphType;
  taxInvoiceNumber: string;
  preview?: ExpenseDraftPreview;
  previewLoading: boolean;
  previewError: boolean;
  onPreviewRetry: () => void;
  currentLanguage: string;
  onLineChange: (index: number, patch: Partial<ExpenseDraftInput['lines'][number]>) => void;
  onPphChange: (value: ExpensePphType) => void;
  onTaxInvoiceChange: (value: string) => void;
}

export default function ExpenseTaxSection({
  lines,
  accountOptions,
  accountLoading,
  accountError,
  hasAccountErrors,
  pphType,
  taxInvoiceNumber,
  preview,
  previewLoading,
  previewError,
  onPreviewRetry,
  currentLanguage,
  onLineChange,
  onPphChange,
  onTaxInvoiceChange,
}: Readonly<ExpenseTaxSectionProps>) {
  const { t } = useTranslation('costs');
  const hasPpn = lines.some((line) => line.ppn);

  return (
    <ExpenseFormSectionCard
      icon={IconCalculator}
      title={t('form.taxTitle')}
      description={t('form.taxHint')}
    >
      <Stack gap="md">
        {accountError && <Alert color="red">{t('form.accountLoadFailed')}</Alert>}
        {lines.map((line, index) => (
          <Stack key={index} gap="sm">
            {index > 0 && <Divider />}
            <Group justify="space-between">
              <Text fw={600} size="sm">
                {t('form.expenseLine', { count: index + 1 })}
              </Text>
              <Text size="sm" c="dimmed">
                {formatExpenseAmount(
                  preview?.lines[index]?.gross ?? Number(line.gross || 0),
                  currentLanguage
                )}
              </Text>
            </Group>
            <Grid gutter="md" align="center">
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Select
                  label={t('form.expenseAccount')}
                  placeholder={t('form.accountPlaceholder')}
                  searchable
                  data={accountOptions}
                  value={line.account || null}
                  rightSection={accountLoading ? <Loader size="xs" /> : undefined}
                  rightSectionPointerEvents="none"
                  disabled={accountLoading || accountError}
                  onChange={(account) => onLineChange(index, { account: account ?? '' })}
                  error={hasAccountErrors && !line.account ? t('form.required') : undefined}
                  required
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Switch
                  mt={{ base: 0, md: 25 }}
                  label={t('form.ppnIncluded')}
                  checked={line.ppn}
                  onChange={(event) => onLineChange(index, { ppn: event.currentTarget.checked })}
                />
              </Grid.Col>
            </Grid>
          </Stack>
        ))}

        <Divider />
        <Grid gutter="md">
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Select
              label={t('form.pphType')}
              data={[
                { value: 'none', label: t('form.pphNone') },
                { value: 'pph23', label: t('form.pph23') },
                { value: 'pph21', label: t('form.pph21') },
              ]}
              value={pphType}
              onChange={(value) => onPphChange((value as ExpensePphType) || 'none')}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 6 }}>
            <TextInput
              label={t('detail.taxInvoiceNumber')}
              placeholder={hasPpn ? t('detail.taxInvoicePlaceholder') : t('detail.noPpn')}
              value={taxInvoiceNumber}
              disabled={!hasPpn}
              onChange={(event) => onTaxInvoiceChange(event.currentTarget.value)}
            />
          </Grid.Col>
        </Grid>

        {previewError && (
          <Alert color="orange" title={t('form.previewUnavailable')}>
            <Button
              mt="xs"
              size="xs"
              variant="light"
              leftSection={<IconRefresh size={14} />}
              onClick={onPreviewRetry}
            >
              {t('form.previewRetry')}
            </Button>
          </Alert>
        )}
        <Paper withBorder radius="md" p="md" bg="gray.0">
          <Stack gap="xs">
            <SummaryRow
              label={t('detail.dppExpense')}
              value={formatExpenseAmount(preview?.subtotal ?? 0, currentLanguage)}
            />
            <SummaryRow
              label={t('detail.inputVat')}
              value={formatExpenseAmount(preview?.taxAmount ?? 0, currentLanguage)}
            />
            {(preview?.withholdingAmount ?? 0) > 0 && (
              <SummaryRow
                label={t('detail.pph')}
                value={`-${formatExpenseAmount(preview?.withholdingAmount ?? 0, currentLanguage)}`}
              />
            )}
            <Divider />
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" fw={700}>
                {t('detail.amountPaidToVendor')}
              </Text>
              <Group gap="xs" wrap="nowrap">
                {previewLoading && <Loader size="xs" />}
                <Text size="sm" fw={700}>
                  {formatExpenseAmount(preview?.finalAmount ?? 0, currentLanguage)}
                </Text>
              </Group>
            </Group>
          </Stack>
        </Paper>
      </Stack>
    </ExpenseFormSectionCard>
  );
}

function SummaryRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm">{value}</Text>
    </Group>
  );
}
