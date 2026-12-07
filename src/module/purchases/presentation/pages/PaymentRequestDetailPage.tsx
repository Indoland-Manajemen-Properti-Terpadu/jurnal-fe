import { Alert, Anchor, Badge, Grid, Group, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconCashBanknote } from '@tabler/icons-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { useSimpleAccounts } from '@/module/chart-of-accounts';
import {
  hasVendorBankAccount,
  paymentRequestActions,
  paymentRequestDetailAmountsVisible,
} from '@/module/purchases/domain/paymentRequest';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { PaymentRequestVendorsCard } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestVendorsCard';
import { PaymentRequestActionBar } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestActionBar';
import { PaymentRequestReadinessNotice } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestReadinessNotice';
import {
  PaymentRequestInfoCard,
  PaymentRequestFundingTransfersCard,
  PaymentRequestItemsCard,
  PaymentRequestSummaryCard,
  PaymentRequestVoucherCard,
} from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestDetailCards';
import { AttachmentsCard } from '@/module/purchases/presentation/components/shared/AttachmentsCard';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { ApprovalCard } from '@/module/purchases/presentation/components/shared/ApprovalCard';
import { DocumentFrame } from '@/module/purchases/presentation/components/shared/DocumentFrame';
import { PaymentStagesCard } from '@/module/purchases/presentation/components/shared/PaymentStagesCard';
import { DocumentJourney } from '@/module/purchases/presentation/components/shared/DocumentJourney';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { useDocumentChain } from '@/module/purchases/presentation/hooks/useDashboard';
import { isClosedStatus } from '@/module/purchases/domain/documentChain';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { usePaymentRequestReadiness } from '@/module/purchases/presentation/hooks/usePaymentRequestReadiness';
import {
  useApprovePaymentRequest,
  useRejectPaymentRequest,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import {
  usePayment,
  usePaymentRequest,
  useOrder,
} from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

const BACK = routes.purchases.payments;

export default function PaymentRequestDetailPage() {
  const { id } = useParams();
  const { t, currentLanguage } = useTranslation('purchases');
  const { can, isLoading: accessLoading } = usePurchaseAccess();
  const canReadPayments = can(PURCHASE_MENU.payments, 'read');
  const canReadPaymentRequests = can(PURCHASE_MENU.paymentRequests, 'read');
  const canUpdateRequest = can(PURCHASE_MENU.paymentRequests, 'update');
  const request = usePaymentRequest(id);
  const voucherDetail = usePayment(request.data?.voucher?.id, canReadPayments);
  const { accounts: paymentAccounts } = useSimpleAccounts(
    { isBankAndCash: true },
    Boolean(request.data?.voucher?.id || request.data?.depositAccountId) &&
      (canReadPayments || canReadPaymentRequests)
  );
  const order = useOrder(request.data?.kind === 'DP' ? request.data.order?.id : undefined);
  const visibleValues = request.data
    ? paymentRequestDetailAmountsVisible(request.data.status, request.data.approval)
    : false;
  const readiness = usePaymentRequestReadiness(
    request.data,
    Boolean(request.data && paymentRequestActions(request.data).submit && canUpdateRequest),
    Boolean(request.data && visibleValues && !request.data.isMultiVendor)
  );
  const journey = useDocumentChain('paymentRequest', id);
  const approve = useApprovePaymentRequest();
  const reject = useRejectPaymentRequest();

  if (accessLoading || request.isLoading) {
    return <StateFrame kind="loading" />;
  }
  const canRead =
    can(PURCHASE_MENU.paymentRequests, 'read') || can(PURCHASE_MENU.approvePayment, 'read');
  if (!canRead) {
    return <StateFrame kind="noAccess" backTo={BACK} />;
  }
  if (request.isError) {
    return request.error?.kind === 'notFound' ? (
      <StateFrame kind="notFound" backTo={BACK} />
    ) : (
      <StateFrame
        kind="error"
        backTo={BACK}
        onRetry={() => {
          request.refetch();
        }}
      />
    );
  }
  const doc = request.data;
  if (!doc) {
    return <StateFrame kind="loading" />;
  }
  const { depositAccountId } = voucherDetail.data ?? {};
  const depositAccount =
    canReadPayments && depositAccountId
      ? paymentAccounts.find((account) => account.id === depositAccountId)
      : undefined;
  const fundingAccount = doc.depositAccount ?? doc.funding?.account ?? depositAccount;
  const fundingAccountLabel = fundingAccount
    ? `${fundingAccount.accountNumber || '—'} · ${fundingAccount.name}`
    : undefined;
  const voucherDepositAccountLabel = depositAccount
    ? `${depositAccount.accountNumber} · ${depositAccount.name}`
    : fundingAccountLabel;
  const detailBankAccounts =
    (doc.vendorBankAccounts ?? [])
      .find((vendor) => vendor.vendorId === doc.vendor?.id)
      ?.bankAccounts.filter((account) => hasVendorBankAccount([account])) ?? [];
  const vendorBankLabel = detailBankAccounts.length
    ? detailBankAccounts
        .map((account) => {
          const details = [account.bankName, account.branch, account.accountNumber]
            .filter(Boolean)
            .join(' · ');
          return `${details} ${t('paymentRequests.form.accountHolder', { name: account.accountHolder })}`;
        })
        .join('; ')
    : readiness.vendorBankLabel;
  const { paymentTermName } = order.data ?? {};
  const relatedOrders = (journey.chain?.purchaseOrders ?? [])
    .filter((purchaseOrder) => !isClosedStatus(purchaseOrder.status))
    .map(({ id: orderId, number }) => ({ id: orderId, number }));
  const otherPaidRequest = (journey.chain?.paymentRequests ?? [])
    .filter((paymentRequest) => paymentRequest.id !== doc.id && paymentRequest.status === 'PAID')
    .slice(-1)[0];
  const relatedPaidVoucher = (journey.chain?.purchasePayments ?? [])
    .filter((voucher) => voucher.status === 'PAID')
    .slice(-1)[0];
  const allBillsPaid =
    doc.items.length > 0 && doc.items.every((item) => item.bill.status === 'PAID');

  return (
    <DocumentFrame
      icon={IconCashBanknote}
      number={doc.number}
      badges={
        <StatusBadge
          status={doc.status}
          label={
            doc.status === 'APPROVED' || doc.status === 'PROCESSED'
              ? t(`paymentRequests.statusLabels.${doc.status}`)
              : doc.statusLabel
          }
          englishLabel={
            doc.status === 'APPROVED' || doc.status === 'PROCESSED'
              ? t(`paymentRequests.statusLabels.${doc.status}`)
              : undefined
          }
        />
      }
      date={formatDay(doc.date, currentLanguage)}
      backTo={BACK}
      backLabel={t('paymentRequests.detail.backToList')}
      actions={<PaymentRequestActionBar doc={doc} readiness={readiness} />}
      waiting={
        doc.status === 'PENDING_APPROVAL' && !paymentRequestActions(doc).decide
          ? t('paymentRequests.detail.waitingApproval', {
              level: doc.approval.pending[0]?.name ?? '',
            })
          : doc.status === 'APPROVED' && !can(PURCHASE_MENU.payments, 'create')
            ? t('paymentRequests.detail.waitingVoucher')
            : undefined
      }
    >
      <Stack gap="lg">
        {doc.status === 'REJECTED' && doc.kind !== 'DP' && (
          <Alert
            color="red"
            variant="light"
            radius="md"
            style={{ border: '1px solid var(--mantine-color-red-5)' }}
            icon={<IconAlertTriangle size={18} />}
            title={
              <Group gap="xs">
                <Badge color="red" variant="light">
                  {t('paymentRequests.detail.rejectedRequestBadge')}
                </Badge>
                {allBillsPaid && (
                  <Badge color="green" variant="light">
                    {t('paymentRequests.detail.paidBillBadge')}
                  </Badge>
                )}
              </Group>
            }
          >
            {allBillsPaid ? (
              <>
                <Text size="sm">{t('paymentRequests.detail.rejectedAlertPaidDescription')}</Text>
                {(otherPaidRequest || relatedPaidVoucher) && (
                  <Text size="sm" mt={4}>
                    {t('paymentRequests.detail.rejectedAlertPaidVia')}{' '}
                    {otherPaidRequest && (
                      <Anchor
                        component={Link}
                        to={routes.purchases.paymentRequestDetail.replace(
                          ':id',
                          otherPaidRequest.id
                        )}
                        fw={700}
                      >
                        {otherPaidRequest.number}
                      </Anchor>
                    )}
                    {otherPaidRequest && relatedPaidVoucher && ' · '}
                    {relatedPaidVoucher && (
                      <Anchor
                        component={Link}
                        to={routes.purchases.paymentDetail.replace(':id', relatedPaidVoucher.id)}
                        fw={700}
                      >
                        {relatedPaidVoucher.number}
                      </Anchor>
                    )}
                  </Text>
                )}
                <Text size="sm" fw={600} mt={4}>
                  {t('paymentRequests.detail.rejectedAlertNoFurtherPayment')}
                </Text>
              </>
            ) : (
              <Text size="sm">{t('paymentRequests.detail.rejectedAlertDescription')}</Text>
            )}
          </Alert>
        )}
        <PaymentRequestReadinessNotice readiness={readiness} />
        <Grid gutter="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="lg">
              <PaymentRequestInfoCard
                doc={doc}
                vendorBankLabel={vendorBankLabel}
                depositAccountLabel={fundingAccountLabel}
                relatedOrders={relatedOrders}
                paymentTermName={paymentTermName ?? undefined}
              />
              <PaymentRequestFundingTransfersCard doc={doc} />
              {doc.order?.isService && <PaymentStagesCard stages={doc.paymentStages} />}
              {(doc.attachments.length > 0 || doc.status === 'DRAFT') && (
                <AttachmentsCard
                  target="paymentRequest"
                  documentId={doc.id}
                  attachments={doc.attachments}
                  canUpload={doc.status === 'DRAFT' && can(PURCHASE_MENU.paymentRequests, 'update')}
                  titleKey={
                    doc.kind === 'DP'
                      ? 'paymentRequests.detail.proformaTitle'
                      : 'paymentRequests.detail.supportingFilesTitle'
                  }
                />
              )}
              <PaymentRequestVendorsCard doc={doc} />
              <PaymentRequestItemsCard doc={doc} paymentTermName={paymentTermName ?? undefined} />
              {!doc.isMultiVendor && (
                <PaymentRequestVoucherCard
                  doc={doc}
                  depositAccountLabel={voucherDepositAccountLabel}
                />
              )}
              {!doc.isMultiVendor &&
                canReadPayments &&
                doc.voucher?.status === 'PAID' &&
                voucherDetail.data && (
                  <AttachmentsCard
                    target="payment"
                    documentId={voucherDetail.data.id}
                    attachments={voucherDetail.data.attachments}
                    canUpload={false}
                    titleKey="paymentRequests.detail.transferProofTitle"
                    subtitleKey="paymentRequests.detail.transferProofSubtitle"
                    showCount
                    showFileActions
                  />
                )}
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="lg">
              <PaymentRequestSummaryCard doc={doc} vendorBankLabel={vendorBankLabel} />
              <ApprovalCard
                kind="paymentRequest"
                id={doc.id}
                approval={doc.approval}
                status={doc.status}
                canApprove={can(PURCHASE_MENU.approvePayment, 'update')}
                busy={approve.isPending || reject.isPending}
                onApprove={(note) => approve.mutate({ id: doc.id, note })}
                onReject={(reason) => reject.mutate({ id: doc.id, reason })}
              />
              <DocumentJourney steps={journey.steps} flowDriven={journey.flowDriven} />
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
    </DocumentFrame>
  );
}
