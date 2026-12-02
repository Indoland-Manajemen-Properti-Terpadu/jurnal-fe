import { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Grid, Group, Stack, Text } from '@mantine/core';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { IconAlertTriangle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { describeApiError, toApiError } from '@/lib/http/apiError';
import { latestRejectedPaymentRequest, type ExpensePphType } from '@/module/costs/domain/expense';
import {
  useApproveExpense,
  useCancelExpense,
  useExpense,
  useExpenseVerificationPreview,
  useRejectExpense,
  useReturnExpense,
  useSubmitExpense,
  useVerifyExpense,
} from '@/module/costs/presentation/hooks/useCostQueries';
import { useMyGrants } from '@/module/user-management';
import { useSimpleAccounts } from '@/module/chart-of-accounts';
import { expenseAccountOptions } from '@/module/costs/domain/expenseAccountEligibility';
import { formatExpenseDateTime } from '@/module/costs/presentation/format';
import { routes } from '@/router/routes';
import { useApprovalRules } from '@/module/settings';
import ExpenseDetailHeader from './ExpenseDetailHeader';
import ExpenseInformationPanel from './ExpenseInformationPanel';
import ExpenseVerificationPanel, { type VerifyLine } from './ExpenseVerificationPanel';
import ExpenseApprovalPanel from './ExpenseApprovalPanel';
import ExpensePayoutPanel from './ExpensePayoutPanel';
import ExpensePaymentRequestsPanel from './ExpensePaymentRequestsPanel';
import ExpenseProofPanel from './ExpenseProofPanel';
import ExpenseDecisionLogPanel from './ExpenseDecisionLogPanel';
import ExpenseJournalPanel from './ExpenseJournalPanel';
import ExpenseDecisionModal, { type ExpenseDecisionAction } from './ExpenseDecisionModal';

const EXPENSE_MENU = 'JP-EXP';
const APPROVAL_MENU = 'JP-EXP-APR';
const PAYMENT_REQUEST_MENU = 'JP-PURCH-PAYREQ';
const APPROVAL_FLOW_MENU = 'JP-SETT-AF';
export default function ExpenseDetailPage() {
  const { id } = useParams();
  const { t, currentLanguage } = useTranslation('costs');
  const navigate = useNavigate();
  const { can, isReady } = useMyGrants();
  const expenseQuery = useExpense(id);
  const approvalRulesQuery = useApprovalRules(can(APPROVAL_FLOW_MENU, 'read'));
  const accountsQuery = useSimpleAccounts();
  const expense = expenseQuery.data;
  const [verifyLines, setVerifyLines] = useState<VerifyLine[]>([]);
  const [pphType, setPphType] = useState<ExpensePphType>('none');
  const [taxInvoiceNumber, setTaxInvoiceNumber] = useState('');
  const [note, setNote] = useState('');
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState<ExpenseDecisionAction>(null);
  const [reason, setReason] = useState('');

  const submitMutation = useSubmitExpense();
  const verifyMutation = useVerifyExpense();
  const returnMutation = useReturnExpense();
  const approveMutation = useApproveExpense();
  const rejectMutation = useRejectExpense();
  const cancelMutation = useCancelExpense();
  const saving =
    submitMutation.isPending ||
    verifyMutation.isPending ||
    returnMutation.isPending ||
    approveMutation.isPending ||
    rejectMutation.isPending ||
    cancelMutation.isPending;

  useEffect(() => {
    if (!expense) {
      return;
    }
    setVerifyLines(
      expense.items.map((item) => ({ account: item.account?.id ?? '', ppn: item.expensePpn }))
    );
    setPphType(
      expense.withholdingTaxCode.toLowerCase().includes('23')
        ? 'pph23'
        : expense.withholdingTaxCode.toLowerCase().includes('21')
          ? 'pph21'
          : 'none'
    );
    setTaxInvoiceNumber(expense.taxInvoiceNumber);
  }, [expense]);

  const accountOptions = expenseAccountOptions(accountsQuery.accounts);
  const previewInput = useMemo(
    () => ({
      lines: verifyLines.map((line, index) => ({ index, ppn: line.ppn })),
      pphType,
    }),
    [pphType, verifyLines]
  );
  const previewQuery = useExpenseVerificationPreview(
    expense?.id,
    previewInput,
    expense?.expenseStage === 'PENDING_VERIFICATION' && verifyLines.length === expense.items.length
  );
  const preview = previewQuery.data;
  const canRead = can(EXPENSE_MENU, 'read') || can(APPROVAL_MENU, 'read');

  const showError = (error: unknown) =>
    notifications.show({
      color: 'red',
      message: describeApiError(error, currentLanguage, {
        rejected: t('errors.rejected'),
        forbidden: t('errors.forbidden'),
        validation: t('errors.save'),
        unauthorized: t('errors.forbidden'),
        notFound: t('errors.notFound'),
        network: t('errors.network'),
        generic: t('errors.save'),
      }),
    });

  const handleVerify = async () => {
    if (!expense) {
      return;
    }
    if (verifyLines.some((line) => !line.account)) {
      notifications.show({ color: 'orange', message: t('form.required') });
      return;
    }
    try {
      await verifyMutation.mutateAsync({
        id: expense.id,
        input: {
          lines: verifyLines.map((line, index) => ({
            index,
            account: line.account,
            ppn: line.ppn,
          })),
          pphType,
          taxInvoiceNumber,
          note,
        },
      });
      notifications.show({ color: 'teal', message: t('detail.verified') });
      setVerificationOpen(false);
      setNote('');
    } catch (error) {
      showError(error);
    }
  };

  const handleAction = async () => {
    if (!expense || !dialogAction) {
      return;
    }
    if (['return', 'reject', 'cancel'].includes(dialogAction) && reason.trim().length < 3) {
      notifications.show({ color: 'orange', message: t('form.required') });
      return;
    }
    try {
      if (dialogAction === 'return') {
        await returnMutation.mutateAsync({ id: expense.id, input: reason.trim() });
      }
      if (dialogAction === 'approve') {
        await approveMutation.mutateAsync({ id: expense.id, input: note.trim() });
      }
      if (dialogAction === 'reject') {
        await rejectMutation.mutateAsync({ id: expense.id, input: reason.trim() });
      }
      if (dialogAction === 'cancel') {
        await cancelMutation.mutateAsync({ id: expense.id, input: reason.trim() });
      }
      setDialogAction(null);
      setReason('');
      setNote('');
      notifications.show({
        color: 'teal',
        message: dialogAction === 'approve' ? t('detail.approved') : t('detail.confirm'),
      });
    } catch (error) {
      showError(error);
    }
  };

  if (!isReady || expenseQuery.isLoading) {
    return (
      <Box p="xl">
        <Text c="dimmed">{t('detail.loading')}</Text>
      </Box>
    );
  }
  if (!canRead) {
    return (
      <Box p="xl">
        <Alert color="red" title={t('errors.forbidden')} />
      </Box>
    );
  }
  if (expenseQuery.isError || !expense) {
    return (
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Alert
          color="red"
          title={
            toApiError(expenseQuery.error).kind === 'notFound'
              ? t('errors.notFound')
              : t('errors.load')
          }
        >
          <Button variant="subtle" onClick={() => navigate(routes.costs.main)}>
            {t('detail.back')}
          </Button>
        </Alert>
      </Box>
    );
  }

  const hasPaymentRequestRight = can(PAYMENT_REQUEST_MENU, 'create');
  const approvalLevels =
    approvalRulesQuery.data?.find((rule) => rule.step.key === 'EXPENSE')?.rule.levels ?? [];
  const approvalEnabled =
    approvalRulesQuery.data?.find((rule) => rule.step.key === 'EXPENSE')?.step.enabled !== false;
  const rejectedPaymentRequest = latestRejectedPaymentRequest(expense.paymentRequestRefs);
  const paidPaymentRequests = expense.paymentRequestRefs.filter(
    (request) => request.status.trim().toUpperCase() === 'PAID'
  );
  const canCreatePaymentRequest =
    expense.expenseStage === 'POSTED' && expense.remainingAmount > 0 && hasPaymentRequestRight;
  const openJournal = () =>
    navigate(
      routes.journalEntries.detail.replace(':idTransaction', expense.journalTransaction || '')
    );

  const handleSubmit = async () => {
    try {
      await submitMutation.mutateAsync({ id: expense.id, input: '' });
    } catch (error) {
      showError(error);
    }
  };

  return (
    <Box p={{ base: 'md', sm: 'xl' }}>
      <Stack gap="lg">
        <ExpenseDetailHeader
          expense={expense}
          saving={saving}
          canEdit={expense.canEdit && can(EXPENSE_MENU, 'update')}
          canSubmit={expense.canSubmit && can(EXPENSE_MENU, 'update')}
          canCreatePaymentRequest={canCreatePaymentRequest}
          canVerify={expense.canVerify && can(EXPENSE_MENU, 'update')}
          onVerify={() => setVerificationOpen(true)}
          onSubmit={handleSubmit}
          onCancel={() => setDialogAction('cancel')}
        />

        {rejectedPaymentRequest && (
          <Alert
            color="orange"
            icon={<IconAlertTriangle size={18} />}
            title={t('detail.paymentRejectedTitle')}
          >
            <Stack gap={4}>
              <Text size="sm">
                <Text
                  component={Link}
                  to={routes.purchases.paymentRequestDetail.replace(
                    ':id',
                    rejectedPaymentRequest.id
                  )}
                  fw={700}
                  c="primary"
                >
                  {rejectedPaymentRequest.number || t('detail.paymentRequest')}
                </Text>{' '}
                {t('detail.paymentRejectedBy', {
                  name: rejectedPaymentRequest.rejectedByName || t('detail.unknownReviewer'),
                  date: formatExpenseDateTime(rejectedPaymentRequest.rejectedAt, currentLanguage),
                })}
                {rejectedPaymentRequest.rejectionReason && (
                  <>
                    {' '}
                    {t('detail.paymentRejectedReason', {
                      reason: rejectedPaymentRequest.rejectionReason,
                    })}
                  </>
                )}
              </Text>
              {expense.remainingAmount > 0 ? (
                <Text size="sm">{t('detail.paymentRejectedGuidance')}</Text>
              ) : (
                <Stack gap={4}>
                  <Text size="sm">{t('detail.paymentRejectedPaidGuidance')}</Text>
                  {paidPaymentRequests.length > 0 && (
                    <Group gap="xs" wrap="wrap">
                      <Text size="sm">{t('detail.paymentPaidVia')}</Text>
                      {paidPaymentRequests.map((paymentRequest) => (
                        <Text
                          key={paymentRequest.id}
                          component={Link}
                          to={routes.purchases.paymentRequestDetail.replace(
                            ':id',
                            paymentRequest.id
                          )}
                          size="sm"
                          fw={700}
                          c="primary"
                        >
                          {paymentRequest.number || t('detail.paymentRequest')}
                        </Text>
                      ))}
                    </Group>
                  )}
                  <Text size="sm" fw={600}>
                    {t('detail.paymentNoFurtherRequest')}
                  </Text>
                </Stack>
              )}
            </Stack>
          </Alert>
        )}

        {expense.expenseStage === 'RETURNED' && expense.expenseReturnNote && (
          <Alert color="orange" title={t('status.RETURNED')}>
            {expense.expenseReturnNote}
          </Alert>
        )}

        <Grid gutter="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="md">
              {expense.pendingApprovers.length > 0 && (
                <ExpenseApprovalPanel
                  expense={expense}
                  canDecide={expense.canDecide}
                  canUpdateApproval={can(APPROVAL_MENU, 'update')}
                  note={note}
                  saving={saving}
                  onNoteChange={setNote}
                  onApprove={() => setDialogAction('approve')}
                  onReject={() => setDialogAction('reject')}
                />
              )}
              <ExpenseInformationPanel expense={expense} />
              {!expense.paidDirect && (
                <ExpensePaymentRequestsPanel
                  expense={expense}
                  canCreatePaymentRequest={
                    expense.expenseStage === 'POSTED' &&
                    expense.remainingAmount > 0 &&
                    hasPaymentRequestRight
                  }
                />
              )}
              <ExpenseProofPanel expense={expense} />
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="md">
              <ExpensePayoutPanel expense={expense} />
              <ExpenseDecisionLogPanel
                expense={expense}
                approvalLevels={approvalLevels}
                approvalEnabled={approvalEnabled}
              />
              <ExpenseJournalPanel expense={expense} onOpenJournal={openJournal} />
            </Stack>
          </Grid.Col>
        </Grid>

        <ExpenseVerificationPanel
          opened={verificationOpen && expense.canVerify && can(EXPENSE_MENU, 'update')}
          expense={expense}
          lines={verifyLines}
          accountOptions={accountOptions}
          pphType={pphType}
          taxInvoiceNumber={taxInvoiceNumber}
          preview={preview}
          note={note}
          saving={saving}
          onClose={() => setVerificationOpen(false)}
          onLineChange={(index, patch) => {
            setVerifyLines((current) => {
              const next = current.map((line, lineIndex) =>
                lineIndex === index ? { ...line, ...patch } : line
              );
              if (!next.some((line) => line.ppn)) setTaxInvoiceNumber('');
              return next;
            });
          }}
          onPphChange={setPphType}
          onTaxInvoiceChange={setTaxInvoiceNumber}
          onNoteChange={setNote}
          onVerify={handleVerify}
          onReturn={() => {
            setVerificationOpen(false);
            setDialogAction('return');
          }}
        />

        <ExpenseDecisionModal
          action={dialogAction}
          reason={reason}
          note={note}
          saving={saving}
          onReasonChange={setReason}
          onClose={() => {
            setDialogAction(null);
            setReason('');
          }}
          onConfirm={handleAction}
        />
      </Stack>
    </Box>
  );
}
