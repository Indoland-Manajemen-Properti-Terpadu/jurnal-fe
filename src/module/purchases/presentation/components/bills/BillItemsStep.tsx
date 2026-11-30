import type { ReactNode } from 'react';
import { Box, Stack, Text } from '@mantine/core';
import { IconListDetails } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { BillFormErrors, BillFormValues } from '@/module/purchases/domain/billForm';
import type { BillEstimate, BillSourceDoc } from '@/module/purchases/domain/billSources';
import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';
import type { BillPreview } from '@/module/purchases/infrastructure/purchaseBillPreview';
import { BillEstimateSummary, BillPickedItems } from './BillPickedItems';
import { BillInvoiceTotalCheck } from './BillInvoiceTotalCheck';
import { BillManualLines } from './BillManualLines';
import { BillPriceChangeState } from './BillPriceChangeState';
import { useBillPricing } from './useBillPricing';
import { useBillPriceChange } from './useBillPriceChange';
import { WizardCard } from '../shared/wizard/WizardCard';

interface BillItemsStepProps {
  source: BillSource;
  picked: BillSourceDoc[];
  values: BillFormValues;
  errors: BillFormErrors;
  showErrors: boolean;
  quantityError: boolean;
  estimate: BillEstimate;
  preview?: BillPreview;
  pricing: ReturnType<typeof useBillPricing>;
  priceChange: ReturnType<typeof useBillPriceChange>;
  footer: ReactNode;
  onQuantity: (key: string, quantity: number) => void;
  onLinesChange: (lines: BillFormValues['lines']) => void;
  onInvoiceTotalChange: (value: BillFormValues['vendorInvoiceTotal']) => void;
}

export const BillItemsStep = ({
  source,
  picked,
  values,
  errors,
  showErrors,
  quantityError,
  estimate,
  preview,
  pricing,
  priceChange,
  footer,
  onQuantity,
  onLinesChange,
  onInvoiceTotalChange,
}: Readonly<BillItemsStepProps>) => {
  const { t } = useTranslation('purchases');
  return (
    <WizardCard
      icon={<IconListDetails size={20} />}
      title={t('bills.wizard.items')}
      description={t('bills.wizard.itemsHint')}
      hintTitle={picked[0]?.vendor.name ?? (values.vendorName || undefined)}
      hint={picked.map((doc) => doc.number).join(', ') || undefined}
      summary={
        source === 'MANUAL' ? undefined : (
          <Stack gap="md">
            <BillEstimateSummary estimate={estimate} preview={preview} />
            {source === 'RECEIPT' && (
              <Box maw={460} ml="auto">
                <BillInvoiceTotalCheck
                  value={values.vendorInvoiceTotal}
                  expectedTotal={preview?.total ?? null}
                  precision={preview?.precision ?? 2}
                  onChange={onInvoiceTotalChange}
                />
              </Box>
            )}
            {picked.length > 0 && (
              <BillPriceChangeState
                sourceIsManual={false}
                gate={priceChange.gate}
                orderId={priceChange.orderId}
                orderNumber={priceChange.orderNumber}
                previewReady={pricing.previewReady}
                previewLoading={pricing.previewLoading}
                previewError={pricing.previewError}
                refreshLoading={priceChange.order.isFetching || pricing.previewLoading}
                pendingRequest={priceChange.pendingRequest}
                requestDisabled={priceChange.requestDisabled || !priceChange.gate.canRequest}
                onRequest={() => priceChange.setDialogOpened(true)}
                onRefresh={() => {
                  priceChange.refreshStatus().catch(() => undefined);
                }}
              />
            )}
          </Stack>
        )
      }
      footer={footer}
    >
      {source === 'MANUAL' ? (
        <BillManualLines
          lines={values.lines}
          errors={errors}
          showErrors={showErrors}
          onChange={onLinesChange}
        />
      ) : (
        <>
          <BillPickedItems estimate={estimate} onQuantity={onQuantity} />
          {showErrors && quantityError && (
            <Text size="sm" c="red" mt="sm" role="alert">
              {t('bills.form.error.qtyEmpty')}
            </Text>
          )}
        </>
      )}
      {showErrors && errors.fields.lines && source === 'MANUAL' && (
        <Text size="sm" c="red" mt="sm" role="alert">
          {t('bills.form.error.linesEmpty')}
        </Text>
      )}
    </WizardCard>
  );
};
