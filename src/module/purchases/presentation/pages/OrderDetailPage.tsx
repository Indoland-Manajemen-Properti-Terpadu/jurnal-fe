import { Grid, Stack } from '@mantine/core';
import { IconShoppingCart } from '@tabler/icons-react';
import { useParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { PurchaseExportMenu } from '@/module/purchases/presentation/components/shared/PurchaseExportMenu';
import { exportPurchaseDetail } from '@/module/purchases/infrastructure/purchaseExportApi';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { OrderActionBar } from '@/module/purchases/presentation/components/orders/OrderActionBar';
import { AdvanceCancellationApprovalCard } from '@/module/purchases/presentation/components/orders/AdvanceCancellationApprovalCard';
import { OrderRetentionCard } from '@/module/purchases/presentation/components/orders/OrderRetentionCard';
import { OrderReorderApprovalCard } from '@/module/purchases/presentation/components/orders/OrderReorderApprovalCard';
import { OrderPaymentRequestsCard } from '@/module/purchases/presentation/components/orders/OrderPaymentRequestsCard';
import { OrderReceiptsCard } from '@/module/purchases/presentation/components/orders/OrderReceiptsCard';
import { orderPriceChangeDecisionLog } from '@/module/purchases/presentation/components/orders/orderPriceChangeDecisionLog';
import { PriceChangeApprovalCard } from '@/module/purchases/presentation/components/orders/PriceChangeApprovalCard';
import { PriceChangeHistoryCard } from '@/module/purchases/presentation/components/orders/PriceChangeHistoryCard';
import { PaymentStagesCard } from '@/module/purchases/presentation/components/shared/PaymentStagesCard';
import { OrderSummaryCard } from '@/module/purchases/presentation/components/orders/OrderSummaryCard';
import { orderStatusLabelKey } from '@/module/purchases/presentation/components/orders/orderStatusLabel';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { AmountsCard } from '@/module/purchases/presentation/components/shared/AmountsCard';
import { AttachmentsCard } from '@/module/purchases/presentation/components/shared/AttachmentsCard';
import { DocumentJourney } from '@/module/purchases/presentation/components/shared/DocumentJourney';
import { DocumentFrame } from '@/module/purchases/presentation/components/shared/DocumentFrame';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { BillsTableCard } from '@/module/purchases/presentation/components/shared/BillsTableCard';
import { ApprovalLogCard } from '@/module/purchases/presentation/components/shared/ApprovalLogCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { useDocumentChain } from '@/module/purchases/presentation/hooks/useDashboard';
import {
  useBills,
  useOrder,
  useReceipts,
} from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import {
  useApprovePriceChange,
  useApproveOrderAdvanceCancellation,
  useCancelAdvanceRequest,
  useRejectOrderAdvanceCancellation,
  useRejectPriceChange,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import { routes } from '@/router/routes';

const BACK = routes.purchases.orders;

export default function OrderDetailPage() {
  const { id } = useParams();
  const { t, currentLanguage } = useTranslation('purchases');
  const { can, canRead, isLoading: accessLoading } = usePurchaseAccess();
  const order = useOrder(id);
  const approvePriceChange = useApprovePriceChange();
  const rejectPriceChange = useRejectPriceChange();
  const cancelAdvanceRequest = useCancelAdvanceRequest();
  const approveAdvanceCancellation = useApproveOrderAdvanceCancellation();
  const rejectAdvanceCancellation = useRejectOrderAdvanceCancellation();
  const journey = useDocumentChain('purchaseOrder', id, { withReceipt: order.data?.withReceipt });
  const orderReceipts = useReceipts({ purchaseOrder: id, limit: 50 }, Boolean(id));
  const orderBills = useBills({ purchaseOrder: id, limit: 50 }, Boolean(id));

  if (accessLoading || order.isLoading) {
    return <StateFrame kind="loading" />;
  }
  if (!canRead()) {
    return <StateFrame kind="noAccess" backTo={BACK} />;
  }
  if (order.isError) {
    return order.error?.kind === 'notFound' ? (
      <StateFrame kind="notFound" backTo={BACK} />
    ) : (
      <StateFrame
        kind="error"
        backTo={BACK}
        onRetry={() => {
          order.refetch();
        }}
      />
    );
  }
  const doc = order.data;
  if (!doc) {
    return <StateFrame kind="loading" />;
  }

  const priceChangeRequests = [
    ...doc.priceChangeHistory,
    ...(doc.pendingPriceChange &&
    !doc.priceChangeHistory.some((request) => request.id === doc.pendingPriceChange?.id)
      ? [doc.pendingPriceChange]
      : []),
  ];
  const decisionLog = orderPriceChangeDecisionLog(doc.activityLog, priceChangeRequests, {
    approved: t('orders.detail.priceChangeApprovalApproved'),
    rejected: t('orders.detail.priceChangeApprovalRejected'),
    stage: t('orders.detail.priceChangeStage'),
  });

  const { chain } = journey;

  return (
    <DocumentFrame
      icon={IconShoppingCart}
      number={doc.number}
      badges={
        <StatusBadge
          status={doc.status}
          label={doc.statusLabel}
          englishLabel={
            orderStatusLabelKey(doc.status, doc.isService)
              ? t(orderStatusLabelKey(doc.status, doc.isService) as string)
              : undefined
          }
        />
      }
      date={`${doc.documentLabel} · ${formatDay(doc.date, currentLanguage)}`}
      backTo={BACK}
      backLabel={t('orders.detail.backToList')}
      actions={
        <>
          <PurchaseExportMenu
            fileName={doc.number}
            description={doc.number}
            download={(format) => exportPurchaseDetail('order', doc.id, format)}
          />
          <OrderActionBar order={doc} />
        </>
      }
    >
      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="lg">
            <OrderSummaryCard
              order={doc}
              orderBills={orderBills.data?.items ?? []}
              canCancelAdvancePermission={can(PURCHASE_MENU.advanceCancel, 'delete')}
              isCancelAdvancePending={cancelAdvanceRequest.isPending}
              onCancelAdvance={(requestId, reason) =>
                cancelAdvanceRequest.mutateAsync({ orderId: doc.id, requestId, reason })
              }
            />
            <AdvanceCancellationApprovalCard
              cancellation={doc.advanceCancellationApproval}
              busy={approveAdvanceCancellation.isPending || rejectAdvanceCancellation.isPending}
              onApprove={(note) => approveAdvanceCancellation.mutate({ orderId: doc.id, note })}
              onReject={(reason) => rejectAdvanceCancellation.mutate({ orderId: doc.id, reason })}
            />
            {doc.isService && <PaymentStagesCard stages={doc.paymentStages} />}
            <PriceChangeApprovalCard
              request={doc.pendingPriceChange}
              canApprove={can(PURCHASE_MENU.approvePriceChange, 'update')}
              busy={approvePriceChange.isPending || rejectPriceChange.isPending}
              onApprove={(note) => {
                const request = doc.pendingPriceChange;
                if (request?.approvalStage !== null && request) {
                  approvePriceChange.mutate({
                    id: request.id,
                    approvalStage: request.approvalStage,
                    note,
                  });
                }
              }}
              onReject={(reason) => {
                const request = doc.pendingPriceChange;
                if (request?.approvalStage !== null && request) {
                  rejectPriceChange.mutate({
                    id: request.id,
                    approvalStage: request.approvalStage,
                    reason,
                  });
                }
              }}
            />
            <PriceChangeHistoryCard
              history={doc.priceChangeHistory}
              activeRequestId={doc.pendingPriceChange?.id}
            />
            <OrderReorderApprovalCard order={doc} />
            <OrderReceiptsCard
              receipts={orderReceipts.data?.items ?? []}
              refs={chain?.goodsReceipts ?? []}
            />
            {doc.retention && (
              <OrderRetentionCard
                orderId={doc.id}
                retention={doc.retention}
                isService={doc.isService}
                bills={orderBills.data?.items ?? []}
                canRelease={can(PURCHASE_MENU.retentionRelease, 'create')}
              />
            )}
            <BillsTableCard
              title={t('orders.detail.billsTitle')}
              subtitle={t('orders.detail.billsSubtitle')}
              bills={(orderBills.data?.items ?? []).filter(
                (bill) => bill.status !== 'VOID' && bill.kind !== 'RETENTION_RELEASE'
              )}
              emptyText={t('orders.detail.billsEmpty')}
            />
            <OrderPaymentRequestsCard
              references={chain?.paymentRequests ?? []}
              canRead={can(PURCHASE_MENU.paymentRequests, 'read')}
            />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack gap="lg">
            <AmountsCard
              subtotal={doc.subtotal}
              discountAmount={doc.discountAmount}
              taxAmount={doc.taxAmount}
              taxDetails={doc.taxDetails}
              withholdingAmount={doc.withholdingAmount}
              closing={{ label: t('orders.detail.total'), value: doc.finalAmount }}
              subtitle={t('orders.detail.amountsSubtitle')}
            />
            {decisionLog.length > 0 && <ApprovalLogCard entries={decisionLog} />}
            <DocumentJourney steps={journey.steps} flowDriven={journey.flowDriven} />
            <AttachmentsCard
              target="order"
              documentId={doc.id}
              attachments={doc.attachments}
              canUpload={can(PURCHASE_MENU.documents, 'update') && doc.status !== 'VOID'}
            />
          </Stack>
        </Grid.Col>
      </Grid>
    </DocumentFrame>
  );
}
