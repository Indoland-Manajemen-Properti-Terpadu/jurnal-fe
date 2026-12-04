import { IconCalculator } from '@tabler/icons-react';
import type { PurchaseBill } from '@/module/purchases/domain/purchaseDocuments';
import { useTranslation } from '@/i18n';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { SummaryRows } from '@/module/purchases/presentation/components/shared/SummaryRows';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

export const BillRetentionReleaseAmountsCard = ({ bill }: Readonly<{ bill: PurchaseBill }>) => {
  const { t } = useTranslation('purchases');
  return (
    <SectionCard
      icon={IconCalculator}
      label
      flush
      title={t('bills.detail.retentionAmountsTitle')}
      subtitle={t('bills.detail.retentionAmountsSubtitle')}
    >
      <SummaryRows
        rows={[
          { label: t('bills.detail.retentionTotal'), value: formatAmount(bill.total) },
          ...(bill.withholdingAmount > 0
            ? [
                {
                  label: t('bills.detail.retentionWithholding'),
                  value: `-${formatAmount(bill.withholdingAmount)}`,
                  tone: 'danger' as const,
                },
              ]
            : []),
        ]}
        total={{
          label: t('bills.detail.retentionPaid'),
          value: formatAmount(bill.finalAmount),
          tone: 'success',
        }}
      />
    </SectionCard>
  );
};
