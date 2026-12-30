import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Group,
  Loader,
  MultiSelect,
  Switch,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { IconPlus, IconReceipt2, IconTrash } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import type { ExpenseDraftInput, ExpenseDraftPreview } from '@/module/costs/domain/expense';
import { routes } from '@/router/routes';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';

interface ExpenseLinesSectionProps {
  lines: ExpenseDraftInput['lines'];
  hasErrors: boolean;
  currentLanguage: string;
  priceIncludesTax: boolean;
  ppnTaxOptions: Array<{ value: string; label: string; disabled?: boolean }>;
  additionalTaxOptions: Array<{ value: string; label: string; disabled?: boolean }>;
  hasPpnTax: boolean;
  hasAdditionalTax: boolean;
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
  ppnTaxOptions,
  additionalTaxOptions,
  hasPpnTax,
  hasAdditionalTax,
  taxSettingsLoading,
  taxSettingsError,
  onLinesChange,
  onLineChange,
  onPriceIncludesTaxChange,
  onTaxSettingsRetry,
}: Readonly<ExpenseLinesSectionProps>) {
  const { t } = useTranslation('costs');
  const amountBeforeTax = formatExpenseAmount(preview?.subtotal ?? 0, currentLanguage);
  const selectedPpn = [...new Set(lines.map((line) => line.ppnTax).filter(Boolean))];
  const selectedAdditional = [...new Set(lines.map((line) => line.pphTax).filter(Boolean))];
  const taxRows = [
    ...selectedPpn.map((taxId) => ({
      id: taxId,
      label: ppnTaxOptions.find((option) => option.value === taxId)?.label ?? t('form.ppnTax'),
      sign: '+',
      amount:
        preview?.lines.reduce(
          (total, item, index) => total + (lines[index]?.ppnTax === taxId ? item.taxAmount : 0),
          0
        ) ?? 0,
    })),
    ...selectedAdditional.map((taxId) => ({
      id: taxId,
      label:
        additionalTaxOptions.find((option) => option.value === taxId)?.label ??
        t('form.additionalTax'),
      sign: '−',
      amount:
        preview?.lines.reduce(
          (total, item, index) =>
            total + (lines[index]?.pphTax === taxId ? item.withholdingAmount : 0),
          0
        ) ?? 0,
    })),
  ];
  const paidToRecipient = formatExpenseAmount(preview?.finalAmount ?? 0, currentLanguage);
  const showTaxAlerts =
    taxSettingsError ||
    (!taxSettingsLoading && (!ppnTaxOptions.length || !additionalTaxOptions.length));

  return (
    <ExpenseFormSectionCard
      icon={IconReceipt2}
      title={t('form.linesTitle')}
      description={t('form.linesHint')}
      bodyPadding={0}
      rightSection={
        <Switch
          label={t('form.priceIncludesTax')}
          checked={priceIncludesTax}
          onChange={(event) => onPriceIncludesTaxChange(event.currentTarget.checked)}
        />
      }
    >
      <Stack gap={0}>
        {showTaxAlerts && (
          <Box p="md">
            {taxSettingsError ? (
              <Alert color="red" title={t('form.taxSettingsLoadFailed')}>
                <Button size="xs" variant="light" onClick={onTaxSettingsRetry}>
                  {t('form.taxSettingsRetry')}
                </Button>
              </Alert>
            ) : (
              !taxSettingsLoading && (
                <Stack gap="xs">
                  {!ppnTaxOptions.length && (
                    <Alert
                      color="blue"
                      title={t(
                        hasPpnTax ? 'form.ppnMissingAccountTitle' : 'form.ppnNotConfiguredTitle'
                      )}
                    >
                      {t(hasPpnTax ? 'form.ppnMissingAccount' : 'form.ppnNotConfigured')}{' '}
                      <Button
                        component={Link}
                        to={routes.settings.taxes}
                        variant="subtle"
                        size="xs"
                        px={0}
                      >
                        {t('form.openTaxSettings')}
                      </Button>
                    </Alert>
                  )}
                  {!additionalTaxOptions.length && (
                    <Alert
                      color="blue"
                      title={t(
                        hasAdditionalTax
                          ? 'form.additionalTaxMissingAccountTitle'
                          : 'form.additionalTaxNotConfiguredTitle'
                      )}
                    >
                      {t(
                        hasAdditionalTax
                          ? 'form.additionalTaxMissingAccount'
                          : 'form.additionalTaxNotConfigured'
                      )}{' '}
                      <Button
                        component={Link}
                        to={routes.settings.taxes}
                        variant="subtle"
                        size="xs"
                        px={0}
                      >
                        {t('form.openTaxSettings')}
                      </Button>
                    </Alert>
                  )}
                </Stack>
              )
            )}
          </Box>
        )}
        <Table.ScrollContainer minWidth={700} type="native">
          <Table verticalSpacing="sm" style={{ tableLayout: 'fixed' }}>
            <Table.Thead>
              <Table.Tr>
                <Table.Th w="16%">{t('form.category')}</Table.Th>
                <Table.Th w="34%">{t('form.descriptionLine')}</Table.Th>
                <Table.Th w="30%">{t('form.tax')}</Table.Th>
                <Table.Th w="16%">{t('form.gross')}</Table.Th>
                <Table.Th w="4%" />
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
                      placeholder={t('form.descriptionLinePlaceholder')}
                      value={line.description}
                      onChange={(event) =>
                        onLineChange(index, { description: event.currentTarget.value })
                      }
                      error={hasErrors && !line.description.trim() ? t('form.required') : undefined}
                    />
                  </Table.Td>
                  <Table.Td>
                    <MultiSelect
                      aria-label={t('form.tax')}
                      placeholder={
                        line.ppnTax || line.pphTax ? undefined : t('form.taxPlaceholder')
                      }
                      data={[
                        {
                          group: t('form.taxAdds'),
                          items: [
                            ...ppnTaxOptions,
                            ...(line.ppnTax &&
                            !ppnTaxOptions.some((option) => option.value === line.ppnTax)
                              ? [
                                  {
                                    value: line.ppnTax,
                                    label: t('form.ppnMissingFromSettings'),
                                    disabled: true,
                                  },
                                ]
                              : []),
                          ],
                        },
                        {
                          group: t('form.taxDeducts'),
                          items: [
                            ...additionalTaxOptions,
                            ...(line.pphTax &&
                            !additionalTaxOptions.some((option) => option.value === line.pphTax)
                              ? [
                                  {
                                    value: line.pphTax,
                                    label: t('form.additionalTaxMissingFromSettings'),
                                    disabled: true,
                                  },
                                ]
                              : []),
                          ],
                        },
                      ]}
                      value={[line.ppnTax, line.pphTax].filter(Boolean)}
                      searchable
                      hidePickedOptions
                      nothingFoundMessage={t('form.noTaxesAvailable')}
                      disabled={taxSettingsLoading || taxSettingsError}
                      rightSection={taxSettingsLoading ? <Loader size="xs" /> : undefined}
                      rightSectionPointerEvents="none"
                      onChange={(next) => {
                        const added = next.find(
                          (value) => value !== line.ppnTax && value !== line.pphTax
                        );
                        if (added) {
                          onLineChange(
                            index,
                            ppnTaxOptions.some((option) => option.value === added)
                              ? { ppnTax: added }
                              : { pphTax: added }
                          );
                          return;
                        }
                        onLineChange(index, {
                          ppnTax: next.includes(line.ppnTax) ? line.ppnTax : '',
                          pphTax: next.includes(line.pphTax) ? line.pphTax : '',
                        });
                      }}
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
        <Group justify="space-between" align="center" p="md">
          <Button
            variant="subtle"
            leftSection={<IconPlus size={16} />}
            onClick={() =>
              onLinesChange([
                ...lines,
                { category: '', description: '', gross: '', account: '', ppnTax: '', pphTax: '' },
              ])
            }
          >
            {t('form.addLine')}
          </Button>
        </Group>
        <Box bg="gray.0" p="md" style={{ borderTop: '1px solid var(--mantine-color-gray-3)' }}>
          <Stack gap="xs" ml="auto" w={{ base: '100%', sm: 420 }}>
            <PreviewRow
              label={t('form.amountBeforeTax')}
              value={previewLoading ? '—' : amountBeforeTax}
              loading={previewLoading}
            />
            {taxRows.map((tax) => (
              <PreviewRow
                key={`${tax.sign}-${tax.id}`}
                label={tax.label}
                value={
                  previewLoading
                    ? '—'
                    : `${tax.sign}${formatExpenseAmount(tax.amount, currentLanguage)}`
                }
                valueColor={tax.sign === '−' ? 'red' : undefined}
              />
            ))}
            <Group
              justify="space-between"
              wrap="nowrap"
              pt="xs"
              style={{ borderTop: '1px solid var(--mantine-color-gray-3)' }}
            >
              <Text fw={700} size="sm">
                {t('detail.amountPaidToVendor')}
              </Text>
              <Group gap="xs" wrap="nowrap">
                {previewLoading && <Loader size="xs" />}
                <Text fw={700} size="md" c="primary.9">
                  {previewLoading ? '—' : paidToRecipient}
                </Text>
              </Group>
            </Group>
          </Stack>
        </Box>
      </Stack>
    </ExpenseFormSectionCard>
  );
}

function PreviewRow({
  label,
  value,
  loading = false,
  valueColor,
}: Readonly<{ label: string; value: string; loading?: boolean; valueColor?: string }>) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" c="dark.7">
        {label}
      </Text>
      <Group gap="xs" wrap="nowrap">
        {loading && <Loader size="xs" />}
        <Text size="sm" c={valueColor}>
          {value}
        </Text>
      </Group>
    </Group>
  );
}
