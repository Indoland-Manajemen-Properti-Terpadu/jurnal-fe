import { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Group, Stack, Text } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconArrowLeft, IconReceipt2 } from '@tabler/icons-react';
import { useNavigate, useParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { describeApiError, toApiError } from '@/lib/http/apiError';
import {
  emptyExpenseDraft,
  expenseDraftFrom,
  type Expense,
  type ExpenseDraftInput,
  type ExpenseDraftPreviewInput,
} from '@/module/costs/domain/expense';
import {
  toExpenseDraftApiInput,
  toExpenseDraftPreviewApiInput,
} from '@/module/costs/domain/expensePricing';
import {
  useCreateExpenseDraft,
  useExpense,
  useExpenseDraftPreview,
  useExpenseContacts,
  useExpenseTags,
  useCreateExpenseTag,
  useSubmitExpense,
  useUpdateExpenseDraft,
  useUploadExpenseAttachments,
} from '@/module/costs/presentation/hooks/useCostQueries';
import { useMyGrants } from '@/module/user-management';
import { useSimpleAccounts } from '@/module/chart-of-accounts';
import { useEligibleCashAdvances } from '@/module/cash-advance/presentation/hooks/useCashAdvanceQueries';
import { useTaxes } from '@/module/settings';
import { expenseAccountOptions } from '@/module/costs/domain/expenseAccountEligibility';
import {
  configuredExpensePphLabel,
  configuredExpensePpnLabel,
  findConfiguredExpensePph,
  findConfiguredExpensePpn,
} from '@/module/costs/domain/expenseTax';
import { routes } from '@/router/routes';
import ExpenseFormSections from './ExpenseFormSections';
import { plusDays, todayIso } from './expenseFormDate';

const EXPENSE_MENU = 'JP-EXP';

export default function ExpenseFormPage() {
  const { id } = useParams();
  const editMode = Boolean(id);
  const { t, currentLanguage } = useTranslation('costs');
  const navigate = useNavigate();
  const { can, isReady } = useMyGrants();
  const expense = useExpense(id);
  const [values, setValues] = useState<ExpenseDraftInput>(() => {
    const initial = emptyExpenseDraft(todayIso());
    initial.dueDate = plusDays(initial.transactionDate, 14);
    return initial;
  });
  const [priceIncludesTax, setPriceIncludesTax] = useState(false);
  const [cashAdvanceMode, setCashAdvanceMode] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [taxInvoiceFiles, setTaxInvoiceFiles] = useState<File[]>([]);
  const [contactSearch, setContactSearch] = useState('');
  const [debouncedContactSearch] = useDebouncedValue(contactSearch, 300);
  const contacts = useExpenseContacts(debouncedContactSearch);
  const expenseTags = useExpenseTags();
  const createExpenseTag = useCreateExpenseTag();
  const cashAccounts = useSimpleAccounts({ isBankAndCash: true });
  const cashAdvances = useEligibleCashAdvances();
  const expenseAccounts = useSimpleAccounts();
  const taxes = useTaxes();
  const create = useCreateExpenseDraft();
  const update = useUpdateExpenseDraft();
  const upload = useUploadExpenseAttachments();
  const submitExpenseMutation = useSubmitExpense();
  const busy =
    create.isPending ||
    update.isPending ||
    upload.isPending ||
    submitExpenseMutation.isPending ||
    createExpenseTag.isPending;
  const current = expense.data;

  useEffect(() => {
    if (current) {
      const draft = expenseDraftFrom(current);
      if (!draft.withholdingTaxId && current.withholdingTaxCode) {
        const taxCode = current.withholdingTaxCode.trim().toLocaleLowerCase();
        const legacyTax = findConfiguredExpensePph(taxes.data ?? []).find((tax) =>
          tax.name.trim().toLocaleLowerCase().startsWith(taxCode)
        );
        if (legacyTax?.id) draft.withholdingTaxId = legacyTax.id;
      }
      setValues(draft);
      setCashAdvanceMode(Boolean(current.cashAdvance?.id));
      setPriceIncludesTax(true);
      setContactSearch(current.vendor?.name ?? '');
    }
  }, [current, taxes.data]);

  const errors = useMemo(
    () => ({
      vendor: !values.vendor,
      transactionDate: !values.transactionDate || values.transactionDate > todayIso(),
      dueDate: values.payLater && !values.dueDate,
      dueDateBeforeTransaction:
        values.payLater &&
        Boolean(
          values.dueDate && values.transactionDate && values.dueDate < values.transactionDate
        ),
      paidAccount: !values.payLater && !cashAdvanceMode && !values.paidDirect?.account,
      cashAdvance: cashAdvanceMode && !values.cashAdvance,
      paidDate:
        !values.payLater &&
        !cashAdvanceMode &&
        Boolean(
          values.paidDirect?.date &&
          (values.paidDirect.date < values.transactionDate || values.paidDirect.date > todayIso())
        ),
      lines: values.lines.some(
        (line) => !line.category.trim() || !line.description.trim() || !(Number(line.gross) > 0)
      ),
      accounts: values.lines.some((line) => !line.account),
    }),
    [values, cashAdvanceMode]
  );
  const previewInput = useMemo<ExpenseDraftPreviewInput>(
    () =>
      toExpenseDraftPreviewApiInput(
        {
          lines: values.lines.map((line) => ({ gross: Number(line.gross || 0), ppn: line.ppn })),
          withholdingTaxId: values.withholdingTaxId,
        },
        priceIncludesTax
      ),
    [values.lines, values.withholdingTaxId, priceIncludesTax]
  );
  const [debouncedPreviewInput] = useDebouncedValue(previewInput, 250);
  const needsPreview = values.lines.some((line) => Number(line.gross) > 0);
  const expensePreview = useExpenseDraftPreview(debouncedPreviewInput, needsPreview);
  const previewPending =
    needsPreview &&
    (previewInput !== debouncedPreviewInput ||
      expensePreview.isFetching ||
      expensePreview.isError ||
      !expensePreview.data);
  const contactOptions = useMemo(() => {
    const options = (contacts.data ?? []).map(({ id: contactId, name, contactTypes = [] }) => {
      const typeLabel = contactTypes.length
        ? contactTypes.map((type) => t(`form.contactTypes.${type}`)).join(', ')
        : t('form.contactTypeUnknown');
      return {
        value: contactId,
        label: `${name} · ${typeLabel}`,
        displayName: name,
        typeLabel,
      };
    });
    if (current?.vendor && !options.some((option) => option.value === current.vendor?.id)) {
      options.unshift({
        value: current.vendor.id,
        label: current.vendor.name,
        displayName: current.vendor.name,
        typeLabel: '',
      });
    }
    return options;
  }, [current?.vendor, contacts.data, t]);
  const cashOptions = cashAccounts.accounts.map((account) => ({
    value: account.id,
    label: `${account.accountNumber} · ${account.name}`,
  }));
  const configuredPpn = findConfiguredExpensePpn(taxes.data ?? []);
  const ppnLabel = configuredPpn ? configuredExpensePpnLabel(configuredPpn) : null;
  const pphTaxOptions = findConfiguredExpensePph(taxes.data ?? []).map((tax) => ({
    value: tax.id as string,
    label: configuredExpensePphLabel(tax),
  }));

  const patch = (next: Partial<ExpenseDraftInput>) =>
    setValues((currentValues) => ({ ...currentValues, ...next }));
  const patchLine = (index: number, next: Partial<ExpenseDraftInput['lines'][number]>) =>
    patch({
      lines: values.lines.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...next } : line
      ),
    });
  const changeTagNames = async (names: string[]) => {
    const availableTags = expenseTags.data ?? [];
    const tagIds: string[] = [];
    try {
      for (const name of names) {
        const normalizedName = name.trim();
        if (normalizedName) {
          const existing = availableTags.find(
            (tag) => tag.name.trim().toLocaleLowerCase() === normalizedName.toLocaleLowerCase()
          );
          const tag = existing ?? (await createExpenseTag.mutateAsync(normalizedName));
          if (!tagIds.includes(tag.id)) tagIds.push(tag.id);
        }
      }
      patch({ tags: tagIds });
    } catch {
      notifications.show({ color: 'red', message: t('form.tagCreateFailed') });
    }
  };
  const showError = (error: unknown) => {
    const apiError = toApiError(error);
    const message = apiError.fieldErrors.some(
      (fieldError) => fieldError.code === 'DUPLICATE_VENDOR_INVOICE'
    )
      ? t('form.duplicateInvoiceNumber')
      : describeApiError(error, currentLanguage, {
          rejected: t('errors.rejected'),
          forbidden: t('errors.forbidden'),
          validation: t('errors.save'),
          unauthorized: t('errors.forbidden'),
          notFound: t('errors.notFound'),
          network: t('errors.network'),
          generic: t('errors.save'),
        });
    notifications.show({ color: 'red', message });
  };

  const save = async (submit: boolean) => {
    setShowValidationErrors(true);
    if (
      errors.vendor ||
      errors.transactionDate ||
      errors.cashAdvance ||
      errors.dueDate ||
      errors.dueDateBeforeTransaction ||
      errors.paidDate ||
      errors.paidAccount ||
      errors.lines ||
      errors.accounts
    ) {
      notifications.show({ color: 'orange', message: t('form.required') });
      return;
    }
    if (submit && previewPending) {
      notifications.show({
        color: 'orange',
        message: t(expensePreview.isError ? 'form.previewUnavailable' : 'form.previewWait'),
      });
      return;
    }
    const existingFileCount = current?.attachments.length ?? 0;
    if (submit && files.length + existingFileCount === 0) {
      notifications.show({ color: 'orange', message: t('form.fileRequired') });
      return;
    }
    if (files.length + taxInvoiceFiles.length + existingFileCount > 5) {
      notifications.show({ color: 'orange', message: t('form.fileCountExceeded') });
      return;
    }
    if ([...files, ...taxInvoiceFiles].some((file) => file.size > 5 * 1024 * 1024)) {
      notifications.show({ color: 'orange', message: t('form.fileTooLarge') });
      return;
    }
    const input = toExpenseDraftApiInput(
      {
        ...values,
        paidDirect: values.payLater || cashAdvanceMode
          ? null
          : {
              date: values.paidDirect?.date || values.transactionDate,
              source: values.paidDirect?.source || '',
              account: values.paidDirect?.account || '',
            },
      },
      priceIncludesTax
    );
    let savedExpense: Expense | undefined;
    try {
      savedExpense =
        editMode && id ? await update.mutateAsync({ id, input }) : await create.mutateAsync(input);
      const attachments = [...files, ...taxInvoiceFiles];
      if (attachments.length) await upload.mutateAsync({ id: savedExpense.id, files: attachments });
      if (submit) {
        await submitExpenseMutation.mutateAsync({ id: savedExpense.id, input: '' });
      }
      notifications.show({
        color: 'teal',
        message: submit ? t('form.submitted') : t('form.saved'),
      });
      navigate(routes.costs.detail.replace(':id', savedExpense.id));
    } catch (error) {
      showError(error);
      if (!editMode && savedExpense) {
        navigate(routes.costs.detail.replace(':id', savedExpense.id));
      }
    }
  };

  const loading = !isReady || (editMode && expense.isLoading);
  const allowed = can(EXPENSE_MENU, editMode ? 'update' : 'create');
  if (loading) {
    return (
      <Box p="xl">
        <Text c="dimmed">{t('detail.loading')}</Text>
      </Box>
    );
  }
  if (!allowed || (editMode && (!current || !current.canEdit))) {
    return (
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Alert color="red" title={t('errors.forbidden')}>
          {t('errors.forbidden')}
        </Alert>
      </Box>
    );
  }

  const pageTitle = editMode ? t('form.editTitle') : t('form.newTitle');
  const displayedErrors = showValidationErrors
    ? errors
    : {
        vendor: false,
        transactionDate: false,
        dueDate: false,
        dueDateBeforeTransaction: false,
        paidAccount: false,
        cashAdvance: false,
        paidDate: false,
        lines: false,
        accounts: false,
      };
  return (
    <Box p={{ base: 'md', sm: 'xl' }}>
      <Stack gap="lg">
        <Button
          variant="subtle"
          leftSection={<IconArrowLeft size={16} />}
          onClick={() =>
            navigate(editMode && id ? routes.costs.detail.replace(':id', id) : routes.costs.main)
          }
          w="fit-content"
        >
          {t('form.back')}
        </Button>
        <ModuleHeader icon={IconReceipt2} title={pageTitle} description={t('form.description')} />

        <ExpenseFormSections
          values={values}
          errors={displayedErrors}
          current={current}
          currentLanguage={currentLanguage}
          contacts={contactOptions}
          cashOptions={cashOptions}
          cashAdvanceMode={cashAdvanceMode}
          cashAdvanceOptions={(cashAdvances.data ?? []).map((advance) => ({
            value: advance.id,
            label: `${advance.transactionNumber} · ${new Intl.NumberFormat(currentLanguage === 'en' ? 'en-US' : 'id-ID').format(advance.cashOutstanding)}`,
          }))}
          cashAdvanceLoading={cashAdvances.isLoading}
          onCashAdvanceModeChange={setCashAdvanceMode}
          accountOptions={expenseAccountOptions(expenseAccounts.accounts)}
          accountLoading={expenseAccounts.isLoading}
          accountError={expenseAccounts.isError}
          preview={expensePreview.data}
          previewLoading={previewPending}
          previewError={expensePreview.isError}
          priceIncludesTax={priceIncludesTax}
          ppnLabel={ppnLabel}
          pphTaxOptions={pphTaxOptions}
          taxSettingsLoading={taxes.isLoading}
          taxSettingsError={taxes.isError}
          onPreviewRetry={() => expensePreview.refetch()}
          onTaxSettingsRetry={() => taxes.refetch()}
          contactLoading={contacts.isFetching}
          contactSearch={contactSearch}
          setContactSearch={setContactSearch}
          files={files}
          setFiles={setFiles}
          taxInvoiceFiles={taxInvoiceFiles}
          setTaxInvoiceFiles={setTaxInvoiceFiles}
          tagOptions={expenseTags.data ?? []}
          tagNames={values.tags.map(
            (tagId) => expenseTags.data?.find((tag) => tag.id === tagId)?.name ?? tagId
          )}
          tagLoading={expenseTags.isLoading}
          tagCreating={createExpenseTag.isPending}
          tagLoadFailed={expenseTags.isError}
          onTagsChange={changeTagNames}
          onRetryTags={() => expenseTags.refetch()}
          patch={patch}
          patchLine={patchLine}
          onPriceIncludesTaxChange={setPriceIncludesTax}
        />

        <Group justify="space-between" wrap="wrap">
          <Button
            variant="default"
            onClick={() =>
              navigate(editMode && id ? routes.costs.detail.replace(':id', id) : routes.costs.main)
            }
          >
            {t('form.cancel')}
          </Button>
          <Group>
            {editMode && (
              <Button variant="default" loading={busy} onClick={() => save(false)}>
                {t('form.save')}
              </Button>
            )}
            <Button loading={busy} onClick={() => save(true)}>
              {t('form.submit')}
            </Button>
          </Group>
        </Group>
      </Stack>
    </Box>
  );
}
