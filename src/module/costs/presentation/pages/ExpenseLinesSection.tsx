import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Loader,
  NumberInput,
  Select,
  Switch,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { IconPlus, IconReceipt2, IconTrash } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { sumMinor, toMinor } from '@/lib/money/money';
import type { ExpenseDraftInput, ExpenseDraftPreview } from '@/module/costs/domain/expense';
import { routes } from '@/router/routes';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';

interface ExpenseLinesSectionProps {
  lines: ExpenseDraftInput['lines'];
  hasErrors: boolean;
  currentLanguage: string;
  priceIncludesTax: boolean;
  ppnLabel: string | null;
  taxSettingsLoading: boolean;
  taxSettingsError: boolean;
  preview?: ExpenseDraftPreview;
  previewLoading: boolean;
  onLinesChange: (lines: ExpenseDraftInput['lines']) => void;
  onLineChange: (index: number, patch: Partial<ExpenseDraftInput['lines'][number]>) => void;
  onPriceIncludesTaxChange: (value: boolean) => void;
  onTaxSettingsRetry: () => void;
}

export default function ExpenseLinesSection({
  lines,
  hasErrors,
  currentLanguage,
  preview,
  previewLoading,
  priceIncludesTax,
  ppnLabel,
  taxSettingsLoading,
  taxSettingsError,
  onLinesChange,
  onLineChange,
  onPriceIncludesTaxChange,
  onTaxSettingsRetry,
}: Readonly<ExpenseLinesSectionProps>) {
  const { t } = useTranslation('costs');
  const amountBeforeTax = formatExpenseAmount(preview?.subtotal ?? 0, currentLanguage);
  const vatAmount = formatExpenseAmount(preview?.taxAmount ?? 0, currentLanguage);
  const invoiceTotal = formatExpenseAmount(
    preview?.total ?? Number(sumMinor(lines.map((line) => toMinor(line.gross || 0))) / 100),
    currentLanguage
  );

  return (
    <ExpenseFormSectionCard
      icon={IconReceipt2}
      title={t('form.linesTitle')}
      description={t('form.linesHint')}
      rightSection={
        <Switch
          label={t('form.priceIncludesTax')}
          checked={priceIncludesTax}
          onChange={(event) => onPriceIncludesTaxChange(event.currentTarget.checked)}
        />
      }
    >
      <Stack gap="sm">
        {taxSettingsError ? (
          <Alert color="red" title={t('form.taxSettingsLoadFailed')}>
            <Button size="xs" variant="light" onClick={onTaxSettingsRetry}>
              {t('form.taxSettingsRetry')}
            </Button>
          </Alert>
        ) : (
          !taxSettingsLoading &&
          !ppnLabel && (
            <Alert color="yellow" title={t('form.ppnNotConfiguredTitle')}>
              {t('form.ppnNotConfigured')}{' '}
              <Button component={Link} to={routes.settings.taxes} variant="subtle" size="xs" px={0}>
                {t('form.openTaxSettings')}
              </Button>
            </Alert>
          )
        )}
        <Table.ScrollContainer minWidth={900} type="native">
          <Table verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('form.category')}</Table.Th>
                <Table.Th>{t('form.descriptionLine')}</Table.Th>
                <Table.Th>{t('form.tax')}</Table.Th>
                <Table.Th>{t('form.gross')}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {lines.map((line, index) => (
                <Table.Tr key={index}>
                  <Table.Td>
                    <TextInput
                      aria-label={t('form.category')}
                      placeholder={t('form.categoryPlaceholder')}
                      maxLength={100}
                      value={line.category}
                      onChange={(event) =>
                        onLineChange(index, { category: event.currentTarget.value })
                      }
                      error={hasErrors && !line.category.trim() ? t('form.required') : undefined}
                    />
                  </Table.Td>
                  <Table.Td>
                    <TextInput
                      aria-label={t('form.descriptionLine')}
                      value={line.description}
                      onChange={(event) =>
                        onLineChange(index, { description: event.currentTarget.value })
                      }
                      error={hasErrors && !line.description.trim() ? t('form.required') : undefined}
                    />
                  </Table.Td>
                  <Table.Td>
                    <Select
                      aria-label={t('form.tax')}
                      data={[
                        { value: 'none', label: t('form.noPpn') },
                        ...(ppnLabel
                          ? [{ value: 'ppn11', label: ppnLabel }]
                          : line.ppn
                            ? [
                                {
                                  value: 'ppn11',
                                  label: t('form.ppnMissingFromSettings'),
                                  disabled: true,
                                },
                              ]
                            : []),
                      ]}
                      value={line.ppn ? 'ppn11' : 'none'}
                      disabled={taxSettingsLoading || taxSettingsError || (!ppnLabel && !line.ppn)}
                      rightSection={taxSettingsLoading ? <Loader size="xs" /> : undefined}
                      rightSectionPointerEvents="none"
                      onChange={(value) => onLineChange(index, { ppn: value === 'ppn11' })}
                    />
                  </Table.Td>
                  <Table.Td>
                    <NumberInput
                      aria-label={t('form.gross')}
                      leftSection={<Text size="sm">Rp</Text>}
                      min={0}
                      decimalScale={2}
                      decimalSeparator={currentLanguage === 'en' ? '.' : ','}
                      thousandSeparator={currentLanguage === 'en' ? ',' : '.'}
                      value={line.gross}
                      onChange={(gross) =>
                        onLineChange(index, { gross: typeof gross === 'number' ? gross : '' })
                      }
                      error={
                        hasErrors && !(Number(line.gross) > 0)
                          ? t('form.amountPositive')
                          : undefined
                      }
                    />
                  </Table.Td>
                  <Table.Td>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      aria-label={t('form.removeLine')}
                      disabled={lines.length <= 1}
                      onClick={() =>
                        onLinesChange(lines.filter((_, lineIndex) => lineIndex !== index))
                      }
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" align="center">
          <Button
            variant="subtle"
            leftSection={<IconPlus size={16} />}
            onClick={() =>
              onLinesChange([
                ...lines,
                { category: '', description: '', gross: '', account: '', ppn: false },
              ])
            }
          >
            {t('form.addLine')}
          </Button>
        </Group>
        <Stack gap="xs" ml="auto" w={{ base: '100%', sm: 360 }}>
          <PreviewRow
            label={t('form.amountBeforeTax')}
            value={previewLoading ? '—' : amountBeforeTax}
            loading={previewLoading}
          />
          <PreviewRow
            label={ppnLabel ?? t('form.tax')}
            value={previewLoading ? '—' : vatAmount}
            loading={previewLoading}
          />
          <Group
            justify="space-between"
            wrap="nowrap"
            pt="xs"
            style={{ borderTop: '1px solid var(--mantine-color-gray-3)' }}
          >
            <Text fw={700} size="sm">
              {t('form.total')}
            </Text>
            <Group gap="xs" wrap="nowrap">
              {previewLoading && <Loader size="xs" />}
              <Text fw={700} size="md">
                {previewLoading ? '—' : invoiceTotal}
              </Text>
            </Group>
          </Group>
        </Stack>
      </Stack>
    </ExpenseFormSectionCard>
  );
}

function PreviewRow({
  label,
  value,
  loading = false,
}: Readonly<{ label: string; value: string; loading?: boolean }>) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Group gap="xs" wrap="nowrap">
        {loading && <Loader size="xs" />}
        <Text size="sm">{value}</Text>
      </Group>
    </Group>
  );
}
