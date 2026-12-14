import { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Modal, Stack } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconArrowLeft, IconCoins, IconPlus } from '@tabler/icons-react';
import { useNavigate, useParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { describeApiError } from '@/lib/http/apiError';
import { useExpenseContacts } from '@/module/costs/presentation/hooks/useCostQueries';
import { useSimpleAccounts } from '@/module/chart-of-accounts';
import { useMyGrants } from '@/module/user-management';
import { routes } from '@/router/routes';
import type { CashAdvanceDraft } from '@/module/cash-advance/domain/cashAdvance';
import { CashAdvanceDraftForm } from '@/module/cash-advance/presentation/components/CashAdvanceDraftForm';
import { CashAdvanceDetailPanel } from '@/module/cash-advance/presentation/components/CashAdvanceDetailPanel';
import { CashAdvanceListPanel } from '@/module/cash-advance/presentation/components/CashAdvanceListPanel';
import {
  useCashAdvance,
  useCashAdvanceAction,
  useCashAdvanceDraft,
  useCashAdvancePaymentRequest,
  useCashAdvanceRefund,
  useCashAdvances,
} from '@/module/cash-advance/presentation/hooks/useCashAdvanceQueries';

const CASH_ADVANCE_MENU = 'JP-EXP-CA';
const CASH_ADVANCE_APPROVAL_MENU = 'JP-EXP-CA-APR';
const today = () => new Date().toISOString().slice(0, 10);

export default function CashAdvancePage() {
  const { t, currentLanguage } = useTranslation('cashAdvance');
  const navigate = useNavigate();
  const { id } = useParams();
  const grants = useMyGrants();
  const list = useCashAdvances();
  const detail = useCashAdvance(id);
  const contacts = useExpenseContacts('');
  const bankAccounts = useSimpleAccounts({ isBankAndCash: true });
  const [beneficiary, setBeneficiary] = useState('');
  const [purpose, setPurpose] = useState('');
  const [requestedAmount, setRequestedAmount] = useState<number | string>('');
  const [transactionDate, setTransactionDate] = useState(today());
  const [dueDate, setDueDate] = useState(today());
  const [paymentSchedule, setPaymentSchedule] = useState(today());
  const [depositAccount, setDepositAccount] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState<number | string>('');
  const [memo, setMemo] = useState('');
  const [search, setSearch] = useState('');
  const [draftModalOpened, setDraftModalOpened] = useState(false);
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const contactSearch = useExpenseContacts(debouncedSearch);
  const action = useCashAdvanceAction();
  const paymentRequest = useCashAdvancePaymentRequest();
  const refund = useCashAdvanceRefund();
  const advance = detail.data;
  const createOrUpdate = useCashAdvanceDraft(advance?.canEdit ? advance.id : undefined);
  useEffect(() => {
    if (!advance?.canEdit) return;
    setBeneficiary(advance.beneficiary?.id ?? '');
    setPurpose(advance.purpose);
    setRequestedAmount(advance.requestedAmount);
    setTransactionDate(advance.transactionDate.slice(0, 10));
    setDueDate(advance.dueDate.slice(0, 10));
  }, [advance?.id, advance?.canEdit]);
  const canRead = grants.canRead(CASH_ADVANCE_MENU) || grants.canRead(CASH_ADVANCE_APPROVAL_MENU);
  const canCreate = grants.can(CASH_ADVANCE_MENU, 'create');
  const canCreatePaymentRequest = grants.can('JP-PURCH-PAYREQ', 'create');
  const contactOptions = useMemo(() => {
    const rows = contactSearch.data ?? contacts.data ?? [];
    const mapped = rows.map((contact) => ({ value: contact.id, label: contact.name }));
    if (
      advance?.beneficiary &&
      !mapped.some((option) => option.value === advance.beneficiary?.id)
    ) {
      mapped.unshift({ value: advance.beneficiary.id, label: advance.beneficiary.name });
    }
    return mapped;
  }, [advance?.beneficiary, contactSearch.data, contacts.data]);
  const bankOptions = bankAccounts.accounts.map((account) => ({
    value: account.id,
    label: `${account.accountNumber} · ${account.name}`,
  }));

  const describeError = (error: unknown) =>
    describeApiError(error, currentLanguage, {
      rejected: t('errors.rejected'),
      forbidden: t('errors.forbidden'),
      validation: t('errors.generic'),
      unauthorized: t('errors.forbidden'),
      notFound: t('errors.notFound'),
      network: t('errors.network'),
      generic: t('errors.generic'),
    });
  const handleError = (error: unknown) =>
    notifications.show({ color: 'red', message: describeError(error) });
  const runAction = async (actionName: string, body?: Record<string, unknown>) => {
    if (!advance) return;
    try {
      await action.mutateAsync({ id: advance.id, action: actionName, body });
      notifications.show({ color: 'green', message: t(`actions.${actionName}Success`) });
      if (actionName === 'submit' || actionName === 'verify') await list.refetch();
    } catch (error) {
      handleError(error);
    }
  };
  const createDraft = async () => {
    const input: CashAdvanceDraft = {
      transactionDate,
      dueDate,
      beneficiary,
      purpose: purpose.trim(),
      requestedAmount: Number(requestedAmount),
    };
    try {
      const saved = await createOrUpdate.mutateAsync(input);
      notifications.show({
        color: 'green',
        message: t(advance?.canEdit ? 'actions.updated' : 'actions.created'),
      });
      if (advance?.canEdit) {
        await detail.refetch();
        await list.refetch();
      } else {
        setPurpose('');
        setRequestedAmount('');
        setBeneficiary('');
        setTransactionDate(today());
        setDueDate(today());
        setDraftModalOpened(false);
        navigate(routes.cashAdvances.detail.replace(':id', saved.id));
      }
    } catch (error) {
      handleError(error);
    }
  };
  const createPr = async (reimbursement = false) => {
    if (!advance || !depositAccount) return;
    try {
      await paymentRequest.mutateAsync({
        id: advance.id,
        input: { paymentSchedule, depositAccount, memo: memo.trim() },
        reimbursement,
      });
      notifications.show({
        color: 'green',
        message: t(reimbursement ? 'actions.reimbursementPrCreated' : 'actions.payoutPrCreated'),
      });
      setMemo('');
      await detail.refetch();
      await list.refetch();
    } catch (error) {
      handleError(error);
    }
  };
  const recordRefund = async () => {
    if (!advance || !depositAccount) return;
    try {
      await refund.mutateAsync({
        id: advance.id,
        input: {
          transactionDate: today(),
          account: depositAccount,
          amount: Number(refundAmount),
          memo: memo.trim(),
        },
      });
      notifications.show({ color: 'green', message: t('actions.refundRecorded') });
      setRefundAmount('');
      setMemo('');
      await detail.refetch();
      await list.refetch();
    } catch (error) {
      handleError(error);
    }
  };

  if (!canRead && grants.isReady) {
    return (
      <AppShellLayout>
        <Box p="xl">
          <Alert color="red">{t('errors.forbidden')}</Alert>
        </Box>
      </AppShellLayout>
    );
  }

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          {!id && (
            <ModuleHeader
              icon={IconCoins}
              title={t('title')}
              description={t('subtitle')}
              actions={
                canCreate ? (
                  <Button
                    color="primary"
                    leftSection={<IconPlus size={18} />}
                    onClick={() => setDraftModalOpened(true)}
                  >
                    {t('actions.newRequest')}
                  </Button>
                ) : undefined
              }
            />
          )}
          {id && (
            <Button
              variant="subtle"
              leftSection={<IconArrowLeft size={16} />}
              onClick={() => navigate(routes.cashAdvances.main)}
              w="fit-content"
            >
              {t('backToList')}
            </Button>
          )}
          {id && advance?.canEdit && (
            <CashAdvanceDraftForm
              editing={Boolean(advance?.canEdit)}
              beneficiary={beneficiary}
              purpose={purpose}
              requestedAmount={requestedAmount}
              transactionDate={transactionDate}
              dueDate={dueDate}
              contacts={contactOptions}
              saving={createOrUpdate.isPending}
              onBeneficiaryChange={(value) => setBeneficiary(value ?? '')}
              onPurposeChange={setPurpose}
              onAmountChange={setRequestedAmount}
              onTransactionDateChange={setTransactionDate}
              onDueDateChange={setDueDate}
              onSearchChange={setSearch}
              onSubmit={createDraft}
            />
          )}
          {!id && canCreate && (
            <Modal
              opened={draftModalOpened}
              onClose={() => setDraftModalOpened(false)}
              title={t('form.title')}
              centered
              size="lg"
            >
              <CashAdvanceDraftForm
                editing={false}
                inModal
                beneficiary={beneficiary}
                purpose={purpose}
                requestedAmount={requestedAmount}
                transactionDate={transactionDate}
                dueDate={dueDate}
                contacts={contactOptions}
                saving={createOrUpdate.isPending}
                onBeneficiaryChange={(value) => setBeneficiary(value ?? '')}
                onPurposeChange={setPurpose}
                onAmountChange={setRequestedAmount}
                onTransactionDateChange={setTransactionDate}
                onDueDateChange={setDueDate}
                onSearchChange={setSearch}
                onSubmit={createDraft}
              />
            </Modal>
          )}
          {id && detail.isError && <Alert color="red">{describeError(detail.error)}</Alert>}
          {id && advance && (
            <CashAdvanceDetailPanel
              advance={advance}
              canVerify={Boolean(advance.canVerify)}
              canReturn={Boolean(advance.canReturn)}
              canCreatePaymentRequest={canCreatePaymentRequest}
              actionPending={action.isPending}
              paymentRequestPending={paymentRequest.isPending}
              refundPending={refund.isPending}
              bankOptions={bankOptions}
              depositAccount={depositAccount}
              paymentSchedule={paymentSchedule}
              refundAmount={refundAmount}
              setDepositAccount={setDepositAccount}
              setPaymentSchedule={setPaymentSchedule}
              setRefundAmount={setRefundAmount}
              onAction={runAction}
              onCreatePr={createPr}
              onRefund={recordRefund}
            />
          )}
          {!id && (
            <CashAdvanceListPanel
              data={list.data}
              isLoading={list.isLoading}
              error={list.error}
              language={currentLanguage}
              describeError={describeError}
              onOpen={(row) => navigate(routes.cashAdvances.detail.replace(':id', row.id))}
            />
          )}
        </Stack>
      </Box>
    </AppShellLayout>
  );
}
