import type { BillFormValues } from '@/module/purchases/domain/billForm';
import {
  rowKey,
  type BillQuantities,
  type BillSourceDoc,
} from '@/module/purchases/domain/billSources';
import type { useBillPricing } from './useBillPricing';
import type { useBillPriceChange } from './useBillPriceChange';
import { BillPriceChangeDialog } from './BillPriceChangeDialog';

interface Props {
  values: BillFormValues;
  picked: BillSourceDoc[];
  quantities: BillQuantities;
  pricing: ReturnType<typeof useBillPricing>;
  priceChange: ReturnType<typeof useBillPriceChange>;
}

export const BillPriceChangeDialogContainer = ({
  values,
  picked,
  quantities,
  pricing,
  priceChange,
}: Readonly<Props>) => {
  const billLines = picked.flatMap((doc) =>
    [...doc.lines, ...doc.orderLines].flatMap((line) => {
      const quantity = Math.min(
        Math.max(quantities[rowKey(doc.id, line.purchaseOrderItemId)] ?? line.openQty, 0),
        line.openQty
      );
      return quantity > 0
        ? [
            {
              purchaseOrderItemId: line.purchaseOrderItemId,
              description: line.description,
              quantity,
              unitPrice: line.unitPrice,
              taxRate: line.taxRate,
            },
          ]
        : [];
    })
  );

  return (
    <BillPriceChangeDialog
      opened={priceChange.dialogOpened}
      orderNumber={priceChange.orderNumber}
      orderItems={priceChange.order.data?.items ?? []}
      invoiceNumber={values.vendorInvoiceNumber}
      initialInvoiceTotal={values.vendorInvoiceTotal}
      billLines={billLines}
      isPriceIncludeTax={picked[0]?.isPriceIncludeTax ?? false}
      discountType={values.discountKind === 'none' ? null : values.discountKind}
      discountValue={values.discountValue === '' ? 0 : values.discountValue}
      withholdingType={values.withholdingKind === 'none' ? null : values.withholdingKind}
      withholdingValue={values.withholdingValue === '' ? 0 : values.withholdingValue}
      precision={pricing.preview?.precision ?? 2}
      orderLoading={priceChange.order.isLoading}
      orderError={priceChange.order.isError}
      loading={priceChange.mutation.isPending}
      onRetryOrder={() => {
        priceChange.order.refetch();
      }}
      onClose={() => priceChange.setDialogOpened(false)}
      onSubmit={(input) => {
        priceChange.submit(input).catch(() => undefined);
      }}
    />
  );
};
