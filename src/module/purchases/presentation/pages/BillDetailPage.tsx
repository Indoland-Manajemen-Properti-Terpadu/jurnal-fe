import { Grid, Stack } from '@mantine/core';
import { IconFileInvoice, IconReceiptRefund } from '@tabler/icons-react';
import { useParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { PurchaseExportMenu } from '@/module/purchases/presentation/components/shared/PurchaseExportMenu';
import { exportPurchaseDetail } from '@/module/purchases/infrastructure/purchaseExportApi';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { billActions } from '@/module/purchases/domain/purchaseActions';
import { BillActionBar } from '@/module/purchases/presentation/components/bills/BillActionBar';
import { BillInfoCard } from '@/module/purchases/presentation/components/bills/BillInfoCard';
import { BillItemsCard } from '@/module/purchases/presentation/components/bills/BillItemsCard';
import { BillPaymentsCard } from '@/module/purchases/presentation/components/bills/BillPaymentsCard';
import { BillRetentionReleaseAmountsCard } from '@/module/purchases/presentation/components/bills/BillRetentionReleaseAmountsCard';
import { BillVariancesCard } from '@/module/purchases/presentation/components/bills/BillVariancesCard';
import { CreditApplicationsCard } from '@/module/purchases/presentation/components/bills/CreditApplicationsCard';
import { useBillExtras } from '@/module/purchases/presentation/components/bills/billExtras';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { AmountsCard } from '@/module/purchases/presentation/components/shared/AmountsCard';
import { AttachmentsCard } from '@/module/purchases/presentation/components/shared/AttachmentsCard';
import { DocumentJournalsCard } from '@/module/purchases/presentation/components/shared/DocumentJournalsCard';
import { DocumentJourney } from '@/module/purchases/presentation/components/shared/DocumentJourney';
import { DocumentFrame } from '@/module/purchases/presentation/components/shared/DocumentFrame';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';
import { RelatedDocsCard } from '@/module/purchases/presentation/components/shared/RelatedDocsCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { useDocumentChain } from '@/module/purchases/presentation/hooks/useDashboard';
import { useBill } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

const BACK = routes.purchases.bills;

export default function BillDetailPage() {
  const { id } = useParams();
  const { t, currentLanguage } = useTranslation('purchases');
  const { can, canRead, isLoading: accessLoading } = usePurchaseAccess();
  const bill = useBill(id);
  const extras = useBillExtras(id);
  const journey = useDocumentChain('purchaseBill', id);

  if (accessLoading || bill.isLoading) {
    return <StateFrame kind="loading" />;
  }
  if (!canRead()) {
    return <StateFrame kind="noAccess" backTo={BACK} />;
  }
  if (bill.isError) {
    return bill.error?.kind === 'notFound' ? (
      <StateFrame kind="notFound" backTo={BACK} />
    ) : (
      <StateFrame
        kind="error"
        backTo={BACK}
        onRetry={() => {
          bill.refetch();
        }}
      />
    );
  }
  const doc = bill.data;
  if (!doc) {
    return <StateFrame kind="loading" />;
  }
  const open = doc.status === 'VERIFIED' || doc.status === 'PARTIAL_PAID';
  const isRetentionRelease = doc.kind === 'RETENTION_RELEASE';
  const appliedTaxes = doc.items.flatMap((item) =>
    item.taxAmount > 0 && item.tax ? [item.tax] : []
  );
  const uniqueAppliedTaxes = [
    ...new Map(appliedTaxes.map((tax) => [`${tax.name}:${tax.rate}`, tax])).values(),
  ];
  const summaryTaxLabel =
    uniqueAppliedTaxes.length === 1
      ? `${
          currentLanguage === 'en' && /^ppn(?:\s|$)/i.test(uniqueAppliedTaxes[0].name)
            ? 'VAT'
            : uniqueAppliedTaxes[0].name
        } ${new Intl.NumberFormat(currentLanguage, { maximumFractionDigits: 2 }).format(uniqueAppliedTaxes[0].rate)}%`
      : t('amounts.tax');
  const amountRows = [
    { label: t('bills.detail.payableLabel'), value: formatAmount(doc.finalAmount) },
    ...(doc.returnedAmount > 0
      ? [
          {
            label: t('bills.detail.returnedLabel'),
            value: `-${formatAmount(doc.returnedAmount)}`,
            tone: 'danger' as const,
          },
        ]
      : []),
    ...(doc.creditAppliedAmount > 0
      ? [
          {
            label: t('bills.detail.offset'),
            value: `-${formatAmount(doc.creditAppliedAmount)}`,
            tone: 'danger' as const,
          },
        ]
      : []),
    ...(doc.heldAmount > 0
      ? [{ label: t('bills.detail.held'), value: formatAmount(doc.heldAmount) }]
      : []),
    {
      label: t('bills.detail.paid'),
      value: formatAmount(doc.paidAmount),
      tone: 'success' as const,
    },
  ];

  return (
    <DocumentFrame
      icon={IconFileInvoice}
      number={doc.number}
      badges={<StatusBadge status={doc.status} label={doc.displayStatusLabel || doc.statusLabel} />}
      date={formatDay(doc.date, currentLanguage)}
      backTo={BACK}
      backLabel={t('bills.detail.backToList')}
      actions={
        <>
          <PurchaseExportMenu
            fileName={doc.number}
            description={doc.number}
            download={(format) => exportPurchaseDetail('bill', doc.id, format)}
          />
          <BillActionBar bill={doc} />
        </>
      }
    >
      {!isRetentionRelease && (
        <BillVariancesCard bill={doc} findings={extras.data?.variances ?? []} />
      )}
      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="lg">
            <BillInfoCard bill={doc} />
            {!isRetentionRelease && <BillItemsCard bill={doc} />}
            <BillPaymentsCard
              billId={doc.id}
              paymentRequests={doc.paymentRequestRefs}
              canReadPaymentRequests={can(PURCHASE_MENU.paymentRequests, 'read')}
            />
            <RelatedDocsCard
              icon={IconReceiptRefund}
              title={t('bills.detail.returnsTitle')}
              subtitle={t('bills.detail.returnsSubtitle')}
              count={t('bills.detail.returnsCount', { count: doc.returnRefs.length })}
              emptyText={t('bills.detail.returnsEmpty')}
              docs={doc.returnRefs.map((ref) => ({
                ...ref,
                to: routes.purchases.returnDetail.replace(':id', ref.id),
              }))}
            />
            <CreditApplicationsCard
              billId={doc.id}
              allocations={extras.data?.allocations ?? []}
              canVoid={open && can(PURCHASE_MENU.payments, 'delete')}
            />
            <DocumentJournalsCard journals={doc.journals} billNumber={doc.number} />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack gap="lg">
            {isRetentionRelease ? (
              <BillRetentionReleaseAmountsCard bill={doc} />
            ) : (
              <AmountsCard
                subtotal={doc.subtotal}
                discountAmount={doc.discountAmount}
                taxAmount={doc.taxAmount}
                taxDetails={doc.taxDetails}
                retentionAmount={doc.retentionAmount}
                withholdingAmount={doc.withholdingAmount}
                subtotalLabel={t('amounts.taxBase')}
                taxLabel={summaryTaxLabel}
                extra={amountRows}
                closing={{
                  label: t('bills.detail.remaining'),
                  value: doc.remainingAmount,
                  tone: doc.remainingAmount <= 0 ? 'success' : 'default',
                }}
                subtitle={t('bills.detail.amountsSubtitle')}
              />
            )}
            <DocumentJourney steps={journey.steps} flowDriven={journey.flowDriven} />
            {(doc.attachments.length > 0 || doc.status === 'DRAFT') && (
              <AttachmentsCard
                target="bill"
                documentId={doc.id}
                attachments={doc.attachments}
                canUpload={billActions(doc).attach && can(PURCHASE_MENU.documents, 'update')}
                titleKey="attachments.billTitle"
                subtitleKey="attachments.billSubtitle"
                showCount
                showFileActions
              />
            )}
          </Stack>
        </Grid.Col>
      </Grid>
    </DocumentFrame>
  );
}
