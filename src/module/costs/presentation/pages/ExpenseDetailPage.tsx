import { useState } from 'react';
import { Alert, Box, Button, Grid, Stack, Text } from '@mantine/core';
import { useNavigate, useParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import { describeApiError, toApiError } from '@/lib/http/apiError';
import { latestRejectedPaymentRequest } from '@/module/costs/domain/expense';
import { activePaymentRequest } from '@/module/costs/domain/expenseActions';
import { exportExpense, type ExpenseExportType } from '@/module/costs/infrastructure/costApi';
import {
  useApproveExpense,
  useCancelExpense,
  useExpense,
  useRejectExpense,
  useReturnExpense,
  useSubmitExpense,
  useVerifyExpense,
} from '@/module/costs/presentation/hooks/useCostQueries';
import { useMyGrants } from '@/module/user-management';
import { routes } from '@/router/routes';
import { useApprovalRules } from '@/module/settings';
import ExpenseDetailHeader from './ExpenseDetailHeader';
import ExpenseInformationPanel from './ExpenseInformationPanel';
import ExpenseVerificationPanel from './ExpenseVerificationPanel';
import ExpenseActivePaymentRequestAlert from './ExpenseActivePaymentRequestAlert';
import ExpenseRejectedPaymentRequestAlert from './ExpenseRejectedPaymentRequestAlert';
import ExpenseApprovalPanel from './ExpenseApprovalPanel';
import ExpensePayoutPanel from './ExpensePayoutPanel';
import ExpensePaymentRequestsPanel from './ExpensePaymentRequestsPanel';
import ExpenseProofPanel from './ExpenseProofPanel';
import ExpenseDecisionLogPanel from './ExpenseDecisionLogPanel';
import ExpenseJournalPanel from './ExpenseJournalPanel';
import ExpenseDecisionModal, { type ExpenseDecisionAction } from './ExpenseDecisionModal';
import ExpenseApprovalShareModal from './ExpenseApprovalShareModal';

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
  const expense = expenseQuery.data;
  const [note, setNote] = useState('');
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [shareOptionsOpen, setShareOptionsOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState<ExpenseDecisionAction>(null);
  const [reason, setReason] = useState('');
  const [exporting, setExporting] = useState<ExpenseExportType | null>(null);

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

  const handleExport = async (type: ExpenseExportType) => {
    if (!expense || exporting) return;
    setExporting(type);
    try {
      const blob = await exportExpense(expense.id, type);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `biaya-${(expense.transactionNumber || expense.id).replace(/[^a-zA-Z0-9_-]/g, '-')}.${type}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      showError(error);
    } finally {
      setExporting(null);
    }
  };

  const handleVerify = async () => {
    if (!expense) {
      return;
    }
    try {
      await verifyMutation.mutateAsync({ id: expense.id, input: '' });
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
  const existingPaymentRequest = activePaymentRequest(expense);
  const rejectedPaymentRequest = latestRejectedPaymentRequest(expense.paymentRequestRefs);
  const paidPaymentRequests = expense.paymentRequestRefs.filter(
    (request) => request.status.trim().toUpperCase() === 'PAID'
  );
  const canCreatePaymentRequest =
    expense.expenseStage === 'POSTED' &&
    expense.remainingAmount > 0 &&
    hasPaymentRequestRight &&
    !existingPaymentRequest;
  const canShareApproval =
    ['PENDING_VERIFICATION', 'PENDING_APPROVAL'].includes(expense.expenseStage) &&
    expense.pendingApprovers.length > 0;
  const approvalShareContent = () => {
    const title = t('detail.shareApprovalTitle', { number: expense.transactionNumber });
    const message = t('detail.shareApprovalMessage', { number: expense.transactionNumber });
    return { title, message, url: window.location.href };
  };

  const handleShareApproval = () => setShareOptionsOpen(true);

  const copyApprovalLink = async () => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard API is unavailable');
      const { message, url } = approvalShareContent();
      await navigator.clipboard.writeText(`${message}\n${url}`);
      setShareOptionsOpen(false);
      notifications.show({ color: 'teal', message: t('detail.approvalLinkCopied') });
    } catch {
      notifications.show({ color: 'red', message: t('detail.approvalLinkShareFailed') });
    }
  };

  const shareApprovalViaWhatsApp = () => {
    const { message, url } = approvalShareContent();
    const shareUrl = new URL('https://wa.me/');
    shareUrl.searchParams.set('text', `${message}\n${url}`);
    window.open(shareUrl.toString(), '_blank', 'noopener,noreferrer');
    setShareOptionsOpen(false);
  };

  const shareApprovalViaTelegram = () => {
    const { message, url } = approvalShareContent();
    const shareUrl = new URL('https://t.me/share/url');
    shareUrl.searchParams.set('url', url);
    shareUrl.searchParams.set('text', message);
    window.open(shareUrl.toString(), '_blank', 'noopener,noreferrer');
    setShareOptionsOpen(false);
  };

  const shareApprovalViaEmail = () => {
    const { title, message, url } = approvalShareContent();
    window.location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${message}\n\n${url}`)}`;
    setShareOptionsOpen(false);
  };

  const shareApprovalViaInstagram = async () => {
    try {
      const { message, url } = approvalShareContent();
      await navigator.clipboard.writeText(`${message}\n${url}`);
      window.open('https://www.instagram.com/direct/inbox/', '_blank', 'noopener,noreferrer');
      setShareOptionsOpen(false);
      notifications.show({ color: 'teal', message: t('detail.approvalLinkCopiedForInstagram') });
    } catch {
      notifications.show({ color: 'red', message: t('detail.approvalLinkShareFailed') });
    }
  };

  const shareApprovalViaOtherApps = async () => {
    if (!navigator.share) return;
    try {
      const { title, message, url } = approvalShareContent();
      await navigator.share({ title, text: message, url });
      setShareOptionsOpen(false);
      notifications.show({ color: 'teal', message: t('detail.approvalLinkShared') });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      notifications.show({ color: 'red', message: t('detail.approvalLinkShareFailed') });
    }
  };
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
        <ExpenseApprovalShareModal
          opened={shareOptionsOpen}
          onClose={() => setShareOptionsOpen(false)}
          onWhatsApp={shareApprovalViaWhatsApp}
          onTelegram={shareApprovalViaTelegram}
          onEmail={shareApprovalViaEmail}
          onInstagram={shareApprovalViaInstagram}
          onCopyLink={copyApprovalLink}
          onOtherApps={shareApprovalViaOtherApps}
        />
        <ExpenseDetailHeader
          expense={expense}
          saving={saving}
          exporting={exporting}
          onExport={handleExport}
          canEdit={expense.canEdit && can(EXPENSE_MENU, 'update')}
          canSubmit={expense.canSubmit && can(EXPENSE_MENU, 'update')}
          canCreatePaymentRequest={canCreatePaymentRequest}
          canShareApproval={canShareApproval}
          canVerify={expense.canVerify && can(APPROVAL_MENU, 'update')}
          canReturn={expense.canReturn && can(APPROVAL_MENU, 'update')}
          onVerify={() => setVerificationOpen(true)}
          onShareApproval={handleShareApproval}
          onReturn={() => setDialogAction('return')}
          onSubmit={handleSubmit}
          onCancel={() => setDialogAction('cancel')}
        />

        {existingPaymentRequest && (
          <ExpenseActivePaymentRequestAlert request={existingPaymentRequest} />
        )}

        {rejectedPaymentRequest && (
          <ExpenseRejectedPaymentRequestAlert
            request={rejectedPaymentRequest}
            remainingAmount={expense.remainingAmount}
            paidPaymentRequests={paidPaymentRequests}
          />
        )}

        {expense.expenseStage === 'RETURNED' && expense.expenseReturnNote && (
          <Alert color="orange" title={t('status.RETURNED')}>
            {expense.expenseReturnNote}
          </Alert>
        )}

        <Grid gutter="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="md">
              {expense.expenseStage === 'PENDING_APPROVAL' &&
                expense.pendingApprovers.length > 0 && (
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
              <ExpenseDecisionLogPanel expense={expense} approvalLevels={approvalLevels} />
              <ExpenseJournalPanel expense={expense} onOpenJournal={openJournal} />
            </Stack>
          </Grid.Col>
        </Grid>

        <ExpenseVerificationPanel
          opened={verificationOpen && expense.canDecide && can(APPROVAL_MENU, 'update')}
          expense={expense}
          saving={saving}
          onClose={() => setVerificationOpen(false)}
          onVerify={handleVerify}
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
