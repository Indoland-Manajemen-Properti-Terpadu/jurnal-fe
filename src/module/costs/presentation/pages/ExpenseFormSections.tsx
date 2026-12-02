import type { Dispatch, SetStateAction } from 'react';
import { Grid, Loader, Select, SegmentedControl, Stack, Text, TextInput } from '@mantine/core';
import { IconCalendar, IconFileInvoice } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Expense, ExpenseDraftInput } from '@/module/costs/domain/expense';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';
import ExpenseLinesSection from './ExpenseLinesSection';
import ExpenseProofSection from './ExpenseProofSection';

interface ExpenseFormErrors {
  vendor: boolean;
  department: boolean;
  transactionDate: boolean;
  dueDate: boolean;
  dueDateBeforeTransaction: boolean;
  paidAccount: boolean;
  paidDate: boolean;
  lines: boolean;
}

interface ExpenseFormSectionsProps {
  values: ExpenseDraftInput;
  errors: ExpenseFormErrors;
  current?: Expense;
  currentLanguage: string;
  suppliers: Array<{ value: string; label: string }>;
  departments: Array<{ id: string; name: string }>;
  cashOptions: Array<{ value: string; label: string }>;
  supplierLoading: boolean;
  supplierSearch: string;
  setSupplierSearch: Dispatch<SetStateAction<string>>;
  files: File[];
  setFiles: Dispatch<SetStateAction<File[]>>;
  patch: (next: Partial<ExpenseDraftInput>) => void;
  patchLine: (index: number, next: Partial<ExpenseDraftInput['lines'][number]>) => void;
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
  suppliers,
  departments,
  cashOptions,
  supplierLoading,
  supplierSearch,
  setSupplierSearch,
  files,
  setFiles,
  patch,
  patchLine,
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
              rightSection={supplierLoading ? <Loader size="xs" /> : undefined}
              rightSectionPointerEvents="none"
              searchable
              nothingFoundMessage={t('form.noVendorsFound')}
              data={suppliers}
              value={values.vendor || null}
              searchValue={supplierSearch}
              onSearchChange={setSupplierSearch}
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
          <Grid.Col span={{ base: 12, xs: 6 }}>
            <Select
              label={t('form.department')}
              placeholder={t('form.departmentPlaceholder')}
              searchable
              data={departments.map(({ id, name }) => ({ value: id, label: name }))}
              value={values.department || null}
              onChange={(department) => patch({ department: department ?? '' })}
              error={errors.department ? t('form.required') : undefined}
              required
            />
          </Grid.Col>
        </Grid>

        <Stack mt="md" gap="sm">
          <Text fw={600} size="sm">
            {t('form.paymentTitle')}
          </Text>
          <SegmentedControl
            value={values.payLater ? 'later' : 'paid'}
            onChange={(value) => {
              const payLater = value === 'later';
              patch({
                payLater,
                dueDate: payLater ? values.dueDate || addDays(values.transactionDate, 14) : '',
                paidDirect: payLater
                  ? null
                  : values.paidDirect || { date: values.transactionDate, source: '', account: '' },
              });
            }}
            data={[
              { value: 'later', label: t('form.payLater') },
              { value: 'paid', label: t('form.paidDirect') },
            ]}
          />
          <Text size="xs" c="dimmed">
            {t(values.payLater ? 'form.paymentHint' : 'form.paidDirectHint')}
          </Text>
          {values.payLater ? (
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
        onLinesChange={(lines) => patch({ lines })}
        onLineChange={patchLine}
      />

      <ExpenseProofSection
        current={current}
        files={files}
        setFiles={setFiles}
        memo={values.memo}
        onMemoChange={(memo) => patch({ memo })}
      />
    </Stack>
  );
}
