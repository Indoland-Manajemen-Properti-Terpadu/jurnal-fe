import { Grid, Stack } from '@mantine/core';
import { IconWallet } from '@tabler/icons-react';
import { useParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { PurchaseExportMenu } from '@/module/purchases/presentation/components/shared/PurchaseExportMenu';
import { exportPurchaseDetail } from '@/module/purchases/infrastructure/purchaseExportApi';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { PaymentActionBar } from '@/module/purchases/presentation/components/payments/PaymentActionBar';
import { ApprovalPanel } from '@/module/purchases/presentation/components/shared/ApprovalPanel';
import {
  useApprovePayment,
  useRejectPayment,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import {
  PaymentAmountsCard,
  PaymentInfoCard,
  PaymentItemsCard,
} from '@/module/purchases/presentation/components/payments/PaymentDetailCards';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { AttachmentsCard } from '@/module/purchases/presentation/components/shared/AttachmentsCard';
import { DocumentFrame } from '@/module/purchases/presentation/components/shared/DocumentFrame';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { DocumentJournalsCard } from '@/module/purchases/presentation/components/shared/DocumentJournalsCard';
import { DocumentJourney } from '@/module/purchases/presentation/components/shared/DocumentJourney';
import { useDocumentChain } from '@/module/purchases/presentation/hooks/useDashboard';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { usePayment } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

const BACK = routes.purchases.payments;

export default function PaymentDetailPage() {
  const { id } = useParams();
  const { t, currentLanguage } = useTranslation('purchases');
  const { can, isLoading: accessLoading } = usePurchaseAccess();
  const voucher = usePayment(id);
  const journey = useDocumentChain('purchasePayment', id);
  const approveVoucher = useApprovePayment();
  const rejectVoucher = useRejectPayment();

  if (accessLoading || voucher.isLoading) {
    return <StateFrame kind="loading" />;
  }
  if (!can(PURCHASE_MENU.payments, 'read') && !can(PURCHASE_MENU.approveVoucher, 'read')) {
    return <StateFrame kind="noAccess" backTo={BACK} />;
  }
  if (voucher.isError) {
    return voucher.error?.kind === 'notFound' ? (
      <StateFrame kind="notFound" backTo={BACK} />
    ) : (
      <StateFrame
        kind="error"
        backTo={BACK}
        onRetry={() => {
          voucher.refetch();
        }}
      />
    );
  }
  const doc = voucher.data;
  if (!doc) {
    return <StateFrame kind="loading" />;
  }
  const statusLabel = t(`paymentRequests.detail.voucherStatus.${doc.status}`, {
    defaultValue: doc.statusLabel || doc.status,
  });

  return (
    <DocumentFrame
      icon={IconWallet}
      number={doc.number}
      badges={<StatusBadge status={doc.status} label={statusLabel} englishLabel={statusLabel} />}
      date={formatDay(doc.date, currentLanguage)}
      backTo={BACK}
      backLabel={t('payments.detail.backToList')}
      actions={
        <>
          <PurchaseExportMenu
            fileName={doc.number}
            description={doc.number}
            download={(format) => exportPurchaseDetail('payment', doc.id, format)}
          />
          <PaymentActionBar doc={doc} />
        </>
      }
    >
      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="lg">
            {doc.approvalRequired && (
              <ApprovalPanel
                approval={doc.approval}
                status={doc.status}
                canApprove={can(PURCHASE_MENU.approveVoucher, 'update')}
                busy={approveVoucher.isPending || rejectVoucher.isPending}
                onApprove={(note) => approveVoucher.mutate({ id: doc.id, note })}
                onReject={(reason) => rejectVoucher.mutate({ id: doc.id, reason })}
              />
            )}
            <PaymentInfoCard doc={doc} />
            <PaymentItemsCard doc={doc} />
            <DocumentJournalsCard journals={doc.journals} />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack gap="lg">
            <PaymentAmountsCard doc={doc} />
            <DocumentJourney steps={journey.steps} flowDriven={journey.flowDriven} />
            <AttachmentsCard
              target="payment"
              documentId={doc.id}
              attachments={doc.attachments}
              canUpload={can(PURCHASE_MENU.payments, 'update') && doc.status !== 'VOID'}
            />
          </Stack>
        </Grid.Col>
      </Grid>
    </DocumentFrame>
  );
}
