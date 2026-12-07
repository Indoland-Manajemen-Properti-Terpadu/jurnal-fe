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
  useCreateExpenseDraft,
  useExpense,
  useExpenseDraftPreview,
  useExpenseContacts,
  useSubmitExpense,
  useUpdateExpenseDraft,
  useUploadExpenseAttachments,
} from '@/module/costs/presentation/hooks/useCostQueries';
import { useMyGrants } from '@/module/user-management';
import { useSimpleAccounts } from '@/module/chart-of-accounts';
import { expenseAccountOptions } from '@/module/costs/domain/expenseAccountEligibility';
import { routes } from '@/router/routes';
import ExpenseFormSections from './ExpenseFormSections';

const EXPENSE_MENU = 'JP-EXP';
const todayIso = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
const plusDays = (date: string, days: number) => {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
};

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
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [contactSearch, setContactSearch] = useState('');
  const [debouncedContactSearch] = useDebouncedValue(contactSearch, 300);
  const contacts = useExpenseContacts(debouncedContactSearch);
  const cashAccounts = useSimpleAccounts({ isBankAndCash: true });
  const expenseAccounts = useSimpleAccounts();
  const create = useCreateExpenseDraft();
  const update = useUpdateExpenseDraft();
  const upload = useUploadExpenseAttachments();
  const submitExpenseMutation = useSubmitExpense();
  const busy =
    create.isPending || update.isPending || upload.isPending || submitExpenseMutation.isPending;
  const current = expense.data;

  useEffect(() => {
    if (current) {
      setValues(expenseDraftFrom(current));
      setContactSearch(current.vendor?.name ?? '');
    }
  }, [current]);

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
      paidAccount: !values.payLater && !values.paidDirect?.account,
      paidDate:
        !values.payLater &&
        Boolean(
          values.paidDirect?.date &&
          (values.paidDirect.date < values.transactionDate || values.paidDirect.date > todayIso())
        ),
      lines: values.lines.some(
        (line) => !line.category.trim() || !line.description.trim() || !(Number(line.gross) > 0)
      ),
      accounts: values.lines.some((line) => !line.account),
    }),
    [values]
  );
  const previewInput = useMemo<ExpenseDraftPreviewInput>(
    () => ({
      lines: values.lines.map((line) => ({ gross: Number(line.gross || 0), ppn: line.ppn })),
      pphType: values.pphType,
    }),
    [values.lines, values.pphType]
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

  const patch = (next: Partial<ExpenseDraftInput>) =>
    setValues((currentValues) => ({ ...currentValues, ...next }));
  const patchLine = (index: number, next: Partial<ExpenseDraftInput['lines'][number]>) =>
    patch({
      lines: values.lines.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...next } : line
      ),
    });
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
    if (submit && files.length + (current?.attachments.length ?? 0) === 0) {
      notifications.show({ color: 'orange', message: t('form.fileRequired') });
      return;
    }
    if (files.length + (current?.attachments.length ?? 0) > 5) {
      notifications.show({ color: 'orange', message: t('form.fileCountExceeded') });
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      notifications.show({ color: 'orange', message: t('form.fileTooLarge') });
      return;
    }
    const input: ExpenseDraftInput = {
      ...values,
      paidDirect: values.payLater
        ? null
        : {
            date: values.paidDirect?.date || values.transactionDate,
            source: values.paidDirect?.source || '',
            account: values.paidDirect?.account || '',
          },
    };
    let savedExpense: Expense | undefined;
    try {
      savedExpense =
        editMode && id ? await update.mutateAsync({ id, input }) : await create.mutateAsync(input);
      if (files.length) await upload.mutateAsync({ id: savedExpense.id, files });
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
          accountOptions={expenseAccountOptions(expenseAccounts.accounts)}
          accountLoading={expenseAccounts.isLoading}
          accountError={expenseAccounts.isError}
          preview={expensePreview.data}
          previewLoading={previewPending}
          previewError={expensePreview.isError}
          onPreviewRetry={() => expensePreview.refetch()}
          contactLoading={contacts.isFetching}
          contactSearch={contactSearch}
          setContactSearch={setContactSearch}
          files={files}
          setFiles={setFiles}
          patch={patch}
          patchLine={patchLine}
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
