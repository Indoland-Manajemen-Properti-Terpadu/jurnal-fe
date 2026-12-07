import { useState } from 'react';
import { Alert, Box, Button, Grid, Group, Modal, SimpleGrid, Stack, Text } from '@mantine/core';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import {
  IconAlertTriangle,
  IconBrandInstagram,
  IconBrandTelegram,
  IconBrandWhatsapp,
  IconCopy,
  IconMailForward,
  IconShare,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { describeApiError, toApiError } from '@/lib/http/apiError';
import { latestRejectedPaymentRequest } from '@/module/costs/domain/expense';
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
import { formatExpenseDateTime } from '@/module/costs/presentation/format';
import { routes } from '@/router/routes';
import { useApprovalRules } from '@/module/settings';
import ExpenseDetailHeader from './ExpenseDetailHeader';
import ExpenseInformationPanel from './ExpenseInformationPanel';
import ExpenseVerificationPanel from './ExpenseVerificationPanel';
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
  const expense = expenseQuery.data;
  const [note, setNote] = useState('');
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [shareOptionsOpen, setShareOptionsOpen] = useState(false);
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
  const rejectedPaymentRequest = latestRejectedPaymentRequest(expense.paymentRequestRefs);
  const paidPaymentRequests = expense.paymentRequestRefs.filter(
    (request) => request.status.trim().toUpperCase() === 'PAID'
  );
  const canCreatePaymentRequest =
    expense.expenseStage === 'POSTED' && expense.remainingAmount > 0 && hasPaymentRequestRight;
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
        <Modal
          opened={shareOptionsOpen}
          onClose={() => setShareOptionsOpen(false)}
          title={t('detail.shareApproval')}
          centered
          size="sm"
        >
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              {t('detail.shareOptionsDescription')}
            </Text>
            <SimpleGrid cols={1} spacing="xs">
              <Button
                variant="light"
                leftSection={<IconBrandWhatsapp size={18} />}
                onClick={shareApprovalViaWhatsApp}
              >
                WhatsApp
              </Button>
              <Button
                variant="light"
                leftSection={<IconBrandTelegram size={18} />}
                onClick={shareApprovalViaTelegram}
              >
                Telegram
              </Button>
              <Button
                variant="light"
                leftSection={<IconMailForward size={18} />}
                onClick={shareApprovalViaEmail}
              >
                {t('detail.shareViaEmail')}
              </Button>
              <Button
                variant="light"
                leftSection={<IconBrandInstagram size={18} />}
                onClick={shareApprovalViaInstagram}
              >
                {t('detail.shareViaInstagram')}
              </Button>
              <Button
                variant="light"
                leftSection={<IconCopy size={18} />}
                onClick={copyApprovalLink}
              >
                {t('detail.copyApprovalLink')}
              </Button>
              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <Button
                  variant="default"
                  leftSection={<IconShare size={18} />}
                  onClick={shareApprovalViaOtherApps}
                >
                  {t('detail.shareViaOtherApps')}
                </Button>
              )}
            </SimpleGrid>
          </Stack>
        </Modal>
        <ExpenseDetailHeader
          expense={expense}
          saving={saving}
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
