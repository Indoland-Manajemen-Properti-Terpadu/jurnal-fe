import type { Dispatch, SetStateAction } from 'react';
import {
  Grid,
  Group,
  Loader,
  Select,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
} from '@mantine/core';
import { IconAddressBook, IconCalendar, IconFileInvoice } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  Expense,
  ExpenseDraftInput,
  ExpenseDraftPreview,
  ExpenseTag,
} from '@/module/costs/domain/expense';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';
import ExpenseLinesSection from './ExpenseLinesSection';
import ExpenseProofSection from './ExpenseProofSection';
import ExpenseTaxSection from './ExpenseTaxSection';

interface ExpenseFormErrors {
  vendor: boolean;
  transactionDate: boolean;
  dueDate: boolean;
  dueDateBeforeTransaction: boolean;
  paidAccount: boolean;
  cashAdvance: boolean;
  paidDate: boolean;
  lines: boolean;
  accounts: boolean;
}

interface ExpenseFormSectionsProps {
  values: ExpenseDraftInput;
  errors: ExpenseFormErrors;
  current?: Expense;
  currentLanguage: string;
  contacts: Array<{ value: string; label: string; displayName: string; typeLabel: string }>;
  cashOptions: Array<{ value: string; label: string }>;
  cashAdvanceMode: boolean;
  cashAdvanceOptions: Array<{ value: string; label: string }>;
  cashAdvanceLoading: boolean;
  accountOptions: Array<{ value: string; label: string }>;
  accountLoading: boolean;
  accountError: boolean;
  preview?: ExpenseDraftPreview;
  previewLoading: boolean;
  previewError: boolean;
  priceIncludesTax: boolean;
  ppnLabel: string | null;
  pphTaxOptions: Array<{ value: string; label: string }>;
  taxSettingsLoading: boolean;
  taxSettingsError: boolean;
  onPreviewRetry: () => void;
  contactLoading: boolean;
  contactSearch: string;
  setContactSearch: Dispatch<SetStateAction<string>>;
  files: File[];
  setFiles: Dispatch<SetStateAction<File[]>>;
  taxInvoiceFiles: File[];
  setTaxInvoiceFiles: Dispatch<SetStateAction<File[]>>;
  tagOptions: ExpenseTag[];
  tagNames: string[];
  tagLoading: boolean;
  tagCreating: boolean;
  tagLoadFailed: boolean;
  onTagsChange: (names: string[]) => void;
  onRetryTags: () => void;
  patch: (next: Partial<ExpenseDraftInput>) => void;
  onCashAdvanceModeChange: (value: boolean) => void;
  patchLine: (index: number, next: Partial<ExpenseDraftInput['lines'][number]>) => void;
  onPriceIncludesTaxChange: (value: boolean) => void;
  onTaxSettingsRetry: () => void;
}

const addDays = (date: string, days: number) => {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
};

export default function ExpenseFormSections({
  values,
  errors,
  current,
  currentLanguage,
  contacts,
  cashOptions,
  cashAdvanceMode,
  cashAdvanceOptions,
  cashAdvanceLoading,
  accountOptions,
  accountLoading,
  accountError,
  preview,
  previewLoading,
  previewError,
  priceIncludesTax,
  ppnLabel,
  pphTaxOptions,
  taxSettingsLoading,
  taxSettingsError,
  onPreviewRetry,
  contactLoading,
  contactSearch,
  setContactSearch,
  files,
  setFiles,
  taxInvoiceFiles,
  setTaxInvoiceFiles,
  tagOptions,
  tagNames,
  tagLoading,
  tagCreating,
  tagLoadFailed,
  onTagsChange,
  onRetryTags,
  patch,
  onCashAdvanceModeChange,
  patchLine,
  onPriceIncludesTaxChange,
  onTaxSettingsRetry,
}: Readonly<ExpenseFormSectionsProps>) {
  const { t } = useTranslation('costs');

  return (
    <Stack gap="md">
      <ExpenseFormSectionCard
        icon={IconFileInvoice}
        title={t('form.infoTitle')}
        description={t('form.infoHint')}
      >
        <Grid gutter="md">
          <Grid.Col span={{ base: 12, xs: 6 }}>
            <Select
              label={t('form.recipient')}
              placeholder={t('form.recipientPlaceholder')}
              rightSection={contactLoading ? <Loader size="xs" /> : undefined}
              rightSectionPointerEvents="none"
              searchable
              nothingFoundMessage={t('form.noVendorsFound')}
              data={contacts.map(({ value, label }) => ({ value, label }))}
              renderOption={({ option }) => {
                const contact = contacts.find((item) => item.value === option.value);
                return (
                  <Group wrap="nowrap" gap="sm" w="100%">
                    <ThemeIcon size={34} radius="md" variant="light" color="primary">
                      <IconAddressBook size={18} />
                    </ThemeIcon>
                    <Stack gap={2} style={{ minWidth: 0 }}>
                      <Text size="sm" fw={600} truncate>
                        {contact?.displayName ?? option.label}
                      </Text>
                      <Text size="xs" c="dimmed" truncate>
                        {contact?.typeLabel || t('form.contactTypeUnknown')}
                      </Text>
                    </Stack>
                  </Group>
                );
              }}
              value={values.vendor || null}
              searchValue={contactSearch}
              onSearchChange={setContactSearch}
              onChange={(vendor) => patch({ vendor: vendor ?? '' })}
              error={errors.vendor ? t('form.required') : undefined}
              required
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, xs: 6 }}>
            <TextInput
              label={t('form.invoiceNumber')}
              placeholder={t('form.invoiceNumberPlaceholder')}
              value={values.vendorInvoiceNumber}
              onChange={(event) => patch({ vendorInvoiceNumber: event.currentTarget.value })}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, xs: 6 }}>
            <TextInput
              type="date"
              label={t('form.transactionDate')}
              leftSection={<IconCalendar size={16} />}
              value={values.transactionDate}
              onChange={(event) => {
                const transactionDate = event.currentTarget.value;
                patch({
                  transactionDate,
                  dueDate: values.payLater ? addDays(transactionDate, 14) : values.dueDate,
                  paidDirect: values.paidDirect
                    ? { ...values.paidDirect, date: transactionDate }
                    : null,
                });
              }}
              error={errors.transactionDate ? t('form.required') : undefined}
              required
            />
          </Grid.Col>
        </Grid>

        <Stack mt="md" gap="sm">
          <Text fw={600} size="sm">
            {t('form.paymentTitle')}
          </Text>
          <SegmentedControl
            value={cashAdvanceMode ? 'cashAdvance' : values.payLater ? 'later' : 'paid'}
            onChange={(value) => {
              if (value === 'cashAdvance') {
                onCashAdvanceModeChange(true);
                patch({ payLater: false, dueDate: '', paidDirect: null, cashAdvance: '' });
                return;
              }
              onCashAdvanceModeChange(false);
              const payLater = value === 'later';
              patch({
                payLater,
                cashAdvance: '',
                dueDate: payLater ? values.dueDate || addDays(values.transactionDate, 14) : '',
                paidDirect: payLater
                  ? null
                  : values.paidDirect || { date: values.transactionDate, source: '', account: '' },
              });
            }}
            data={[
              { value: 'later', label: t('form.payLater') },
              { value: 'paid', label: t('form.paidDirect') },
              { value: 'cashAdvance', label: t('form.cashAdvance') },
            ]}
          />
          <Text size="xs" c="dimmed">
            {t(cashAdvanceMode ? 'form.cashAdvanceHint' : values.payLater ? 'form.paymentHint' : 'form.paidDirectHint')}
          </Text>
          {cashAdvanceMode ? (
            <Select
              searchable
              label={t('form.cashAdvance')}
              placeholder={t('form.cashAdvance')}
              data={cashAdvanceOptions}
              value={values.cashAdvance || null}
              onChange={(cashAdvance) => patch({ cashAdvance: cashAdvance ?? '' })}
              disabled={cashAdvanceLoading || cashAdvanceOptions.length === 0}
              error={errors.cashAdvance ? t('form.required') : undefined}
              required
            />
          ) : values.payLater ? (
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, xs: 6 }}>
                <TextInput
                  type="date"
                  label={t('form.dueDate')}
                  value={values.dueDate}
                  onChange={(event) => patch({ dueDate: event.currentTarget.value })}
                  error={
                    errors.dueDateBeforeTransaction
                      ? t('form.dueDateBeforeTransaction')
                      : errors.dueDate
                        ? t('form.required')
                        : undefined
                  }
                  required
                />
              </Grid.Col>
            </Grid>
          ) : (
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, xs: 6 }}>
                <TextInput
                  type="date"
                  label={t('form.paidDate')}
                  value={values.paidDirect?.date ?? values.transactionDate}
                  error={errors.paidDate ? t('form.required') : undefined}
                  onChange={(event) =>
                    patch({
                      paidDirect: {
                        ...(values.paidDirect ?? { date: '', source: '', account: '' }),
                        date: event.currentTarget.value,
                      },
                    })
                  }
                />
              </Grid.Col>
              <Grid.Col span={12}>
                <Select
                  label={t('form.paymentAccount')}
                  placeholder={t('form.paymentAccount')}
                  searchable
                  data={cashOptions}
                  value={values.paidDirect?.account || null}
                  onChange={(account) =>
                    patch({
                      paidDirect: {
                        ...(values.paidDirect ?? {
                          date: values.transactionDate,
                          source: '',
                          account: '',
                        }),
                        account: account ?? '',
                      },
                    })
                  }
                  error={errors.paidAccount ? t('form.required') : undefined}
                  required
                />
              </Grid.Col>
            </Grid>
          )}
        </Stack>
      </ExpenseFormSectionCard>

      <ExpenseLinesSection
        lines={values.lines}
        hasErrors={errors.lines}
        currentLanguage={currentLanguage}
        preview={preview}
        previewLoading={previewLoading}
        priceIncludesTax={priceIncludesTax}
        ppnLabel={ppnLabel}
        taxSettingsLoading={taxSettingsLoading}
        taxSettingsError={taxSettingsError}
        onTaxSettingsRetry={onTaxSettingsRetry}
        onLinesChange={(lines) => patch({ lines })}
        onLineChange={patchLine}
        onPriceIncludesTaxChange={onPriceIncludesTaxChange}
      />

      <ExpenseTaxSection
        lines={values.lines}
        accountOptions={accountOptions}
        accountLoading={accountLoading}
        accountError={accountError}
        hasAccountErrors={errors.accounts}
        withholdingTaxId={values.withholdingTaxId}
        pphTaxOptions={pphTaxOptions}
        taxSettingsLoading={taxSettingsLoading}
        taxSettingsError={taxSettingsError}
        taxInvoiceNumber={values.taxInvoiceNumber}
        taxInvoiceFiles={taxInvoiceFiles}
        setTaxInvoiceFiles={setTaxInvoiceFiles}
        remainingFileSlots={Math.max(0, 5 - (current?.attachments.length ?? 0) - files.length)}
        preview={preview}
        previewLoading={previewLoading}
        previewError={previewError}
        onPreviewRetry={onPreviewRetry}
        currentLanguage={currentLanguage}
        onLineChange={(index, next) => {
          patchLine(index, next);
          if (
            next.ppn === false &&
            !values.lines.some((line, lineIndex) => lineIndex !== index && line.ppn)
          ) {
            patch({ taxInvoiceNumber: '' });
          }
        }}
        onPphChange={(withholdingTaxId) => patch({ withholdingTaxId })}
        onTaxInvoiceChange={(taxInvoiceNumber) => patch({ taxInvoiceNumber })}
      />

      <ExpenseProofSection
        current={current}
        files={files}
        setFiles={setFiles}
        reservedFileCount={taxInvoiceFiles.length}
        memo={values.memo}
        onMemoChange={(memo) => patch({ memo })}
        tagOptions={tagOptions}
        tagNames={tagNames}
        tagLoading={tagLoading}
        tagCreating={tagCreating}
        tagLoadFailed={tagLoadFailed}
        onTagsChange={onTagsChange}
        onRetryTags={onRetryTags}
      />
    </Stack>
  );
}
