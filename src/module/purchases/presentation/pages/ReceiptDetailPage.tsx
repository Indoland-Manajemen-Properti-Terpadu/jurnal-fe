import { useRef, useState } from 'react';
import { Button, Grid, Stack } from '@mantine/core';
import {
  IconCalculator,
  IconFileInvoice,
  IconPackageImport,
  IconSend,
  IconX,
} from '@tabler/icons-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { receiptQuantities } from '@/module/purchases/domain/receiptQuantities';
import { PurchaseExportMenu } from '@/module/purchases/presentation/components/shared/PurchaseExportMenu';
import { exportPurchaseDetail } from '@/module/purchases/infrastructure/purchaseExportApi';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { receiptActions } from '@/module/purchases/domain/purchaseActions';
import { OpnameBlockAlert } from '@/module/purchases/presentation/components/receipts/OpnameBlockAlert';
import { ReceiptSummaryCard } from '@/module/purchases/presentation/components/receipts/ReceiptSummaryCard';
import { ReceiptResubmitDialog } from '@/module/purchases/presentation/components/receipts/ReceiptResubmitDialog';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { ApprovalCard } from '@/module/purchases/presentation/components/shared/ApprovalCard';
import { AttachmentsCard } from '@/module/purchases/presentation/components/shared/AttachmentsCard';
import { DocumentJournalsCard } from '@/module/purchases/presentation/components/shared/DocumentJournalsCard';
import { DocumentJourney } from '@/module/purchases/presentation/components/shared/DocumentJourney';
import { DocumentFrame } from '@/module/purchases/presentation/components/shared/DocumentFrame';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';
import { BillsTableCard } from '@/module/purchases/presentation/components/shared/BillsTableCard';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { PaymentStagesCard } from '@/module/purchases/presentation/components/shared/PaymentStagesCard';
import { StatGrid } from '@/module/purchases/presentation/components/shared/StatGrid';
import { ReasonModal } from '@/module/purchases/presentation/components/shared/ReasonModal';
import { ReceiptStatusBadge } from '@/module/purchases/presentation/components/receipts/ReceiptStatusBadge';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { useDocumentChain } from '@/module/purchases/presentation/hooks/useDashboard';
import {
  useApproveReceipt,
  useRejectReceipt,
  useResubmitReceipt,
  useUploadAttachments,
  useVoidReceipt,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import {
  useBills,
  useOrder,
  useReceipt,
} from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { toApiError } from '@/lib/http/apiError';
import { fromMinor, sumMinor, toMinor } from '@/lib/money/money';
import { readBackState } from '@/router/backState';
import { routes } from '@/router/routes';

const LIST = routes.purchases.receipts;

export default function ReceiptDetailPage() {
  const { id } = useParams();
  // Opened from another page (Mutasi Stok), the way back leads there, not to the list of receipts.
  const cameFrom = readBackState(useLocation().state);
  const BACK = cameFrom?.backTo ?? LIST;
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation('purchases');
  const { can, canRead, isLoading: accessLoading } = usePurchaseAccess();
  const receipt = useReceipt(id);
  const order = useOrder(receipt.data?.purchaseOrderId);
  const orderSchedules = Object.fromEntries(
    (order.data?.items ?? []).map((item) => [item.id, item.schedule])
  );
  const journey = useDocumentChain('goodsReceipt', id);
  const orderBills = useBills(
    { purchaseOrder: receipt.data?.purchaseOrderId, limit: 50 },
    Boolean(receipt.data?.purchaseOrderId)
  );
  const voidReceipt = useVoidReceipt();
  const approve = useApproveReceipt();
  const reject = useRejectReceipt();
  const resubmit = useResubmitReceipt();
  const uploadReceiptFiles = useUploadAttachments();
  const [resubmitting, setResubmitting] = useState(false);
  const uploadedResubmitFiles = useRef<string[]>([]);
  const [voiding, setVoiding] = useState(false);

  if (accessLoading || receipt.isLoading) {
    return <StateFrame kind="loading" />;
  }
  if (!canRead()) {
    return <StateFrame kind="noAccess" backTo={BACK} />;
  }
  if (receipt.isError) {
    return receipt.error?.kind === 'notFound' ? (
      <StateFrame kind="notFound" backTo={BACK} />
    ) : (
      <StateFrame
        kind="error"
        backTo={BACK}
        onRetry={() => {
          receipt.refetch();
        }}
      />
    );
  }
  const doc = receipt.data;
  if (!doc) {
    return <StateFrame kind="loading" />;
  }
  const actions = receiptActions(doc);
  const canVoid = actions.void && can(PURCHASE_MENU.receipts, 'delete');
  const canBill = actions.bill && can(PURCHASE_MENU.documents, 'create');
  const canResubmit =
    actions.resubmit && doc.kind === 'SERVICE' && can(PURCHASE_MENU.receipts, 'update');

  const totalReceived = doc.receivedQuantityLabel || receiptQuantities(doc.items, 'receivedQty');
  const totalRejected = doc.rejectedQuantityLabel || receiptQuantities(doc.items, 'rejectedQty');

  return (
    <DocumentFrame
      icon={IconPackageImport}
      number={doc.number}
      badges={<ReceiptStatusBadge receipt={doc} />}
      date={`${doc.documentLabel} · ${formatDay(doc.date, currentLanguage)}`}
      backTo={BACK}
      backLabel={cameFrom?.backLabel ?? t('receipts.detail.backToList')}
      actions={
        <>
          <PurchaseExportMenu
            fileName={doc.number}
            description={doc.number}
            download={(format) => exportPurchaseDetail('receipt', doc.id, format)}
          />
          {canBill && (
            <Button
              radius="md"
              leftSection={<IconFileInvoice size={16} />}
              onClick={() => navigate(`${routes.purchases.billAdd}?receipt=${doc.id}`)}
            >
              {t('receipts.detail.createBill')}
            </Button>
          )}
          {canResubmit && (
            <Button
              radius="md"
              leftSection={<IconSend size={16} />}
              onClick={() => {
                uploadedResubmitFiles.current = [];
                setResubmitting(true);
              }}
            >
              {t('receipts.detail.resubmit')}
            </Button>
          )}
          {canVoid && (
            <Button
              variant="default"
              color="red"
              radius="md"
              leftSection={<IconX size={16} />}
              onClick={() => setVoiding(true)}
            >
              {t('receipts.detail.void', { label: doc.documentLabel })}
            </Button>
          )}
        </>
      }
    >
      <Stack gap="lg">
        <OpnameBlockAlert error={voidReceipt.error} />
        <Grid gutter="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="lg">
              <ReceiptSummaryCard receipt={doc} section="info" />
              {doc.kind === 'SERVICE' && <PaymentStagesCard stages={doc.paymentStages} />}
              <ReceiptSummaryCard receipt={doc} section="lines" orderSchedules={orderSchedules} />
              <BillsTableCard
                title={t('receipts.detail.billsTitle')}
                subtitle={t('receipts.detail.billsSubtitle')}
                bills={(orderBills.data?.items ?? []).filter((bill) =>
                  doc.billRefs.some((ref) => ref.id === bill.id)
                )}
                refs={doc.billRefs}
                emptyText={t('receipts.detail.billsEmpty')}
              />
              {(doc.kind !== 'SERVICE' || doc.status === 'POSTED' || doc.status === 'VOID') && (
                <DocumentJournalsCard journals={doc.journals} />
              )}
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="lg">
              <SectionCard
                icon={IconCalculator}
                label
                flush
                title={t('receipts.detail.summaryTitle')}
                subtitle={t('receipts.detail.summarySubtitle')}
              >
                <StatGrid
                  items={[
                    { label: t('receipts.detail.totalItems'), value: String(doc.items.length) },
                    {
                      label: t('receipts.detail.totalReceived'),
                      value: totalReceived,
                    },
                    ...(doc.kind === 'GOODS'
                      ? [
                          {
                            label: t('receipts.detail.totalRejected'),
                            value: totalRejected,
                          },
                        ]
                      : []),
                    ...(doc.kind !== 'SERVICE' || doc.status === 'POSTED' || doc.status === 'VOID'
                      ? [
                          {
                            label: t('receipts.detail.totalAccrual'),
                            value: formatAmount(
                              Number(
                                fromMinor(
                                  sumMinor(
                                    doc.items.map((item) =>
                                      sumMinor([
                                        toMinor(item.accrualAmount),
                                        toMinor(item.advanceAmount ?? 0),
                                      ])
                                    )
                                  )
                                )
                              )
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
              </SectionCard>
              <ApprovalCard
                kind="receipt"
                id={doc.id}
                approval={doc.approval}
                status={doc.status}
                canApprove={can(PURCHASE_MENU.approveReceipt, 'update')}
                busy={approve.isPending || reject.isPending}
                onApprove={(note) => approve.mutate({ id: doc.id, note })}
                onReject={(reason) => reject.mutate({ id: doc.id, reason })}
              />
              <DocumentJourney steps={journey.steps} flowDriven={journey.flowDriven} />
              <AttachmentsCard
                target="receipt"
                documentId={doc.id}
                attachments={doc.attachments}
                canUpload={can(PURCHASE_MENU.receipts, 'update') && doc.status !== 'VOID'}
              />
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
      <ReasonModal
        opened={voiding}
        title={t('receipts.detail.voidTitle', { label: doc.documentLabel })}
        description={t('receipts.detail.voidDescription')}
        confirmLabel={t('receipts.detail.void', { label: doc.documentLabel })}
        loading={voidReceipt.isPending}
        onClose={() => setVoiding(false)}
        onConfirm={(reason) =>
          voidReceipt.mutate(
            { id: doc.id, reason },
            {
              onSuccess: () => setVoiding(false),
              // The reason in the dialog does not matter once a count blocks it; the page explains why.
              onError: (error) => {
                if (toApiError(error).blockingOpname) setVoiding(false);
              },
            }
          )
        }
      />
      {resubmitting && (
        <ReceiptResubmitDialog
          receipt={doc}
          order={order.data}
          onClose={() => setResubmitting(false)}
          onSubmit={async (input, files) => {
            const pendingFiles = files.filter(
              (file) =>
                !uploadedResubmitFiles.current.includes(
                  `${file.name}:${file.size}:${file.lastModified}`
                )
            );
            if (pendingFiles.length) {
              await uploadReceiptFiles.mutateAsync({
                target: 'receipt',
                id: doc.id,
                files: pendingFiles,
              });
              uploadedResubmitFiles.current.push(
                ...pendingFiles.map((file) => `${file.name}:${file.size}:${file.lastModified}`)
              );
            }
            await resubmit.mutateAsync({ id: doc.id, input });
            setResubmitting(false);
          }}
        />
      )}
    </DocumentFrame>
  );
}
