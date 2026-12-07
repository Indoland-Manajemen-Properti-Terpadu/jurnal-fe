import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { billPriceChangeGate } from '@/module/purchases/domain/billPriceChangeGate';
import {
  openPriceChangeItems,
  type PriceChangeInput,
  type PriceChangeRequest,
} from '@/module/purchases/domain/purchasePriceChanges';
import type { BillFormValues } from '@/module/purchases/domain/billForm';
import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';
import type { BillPreview } from '@/module/purchases/infrastructure/purchaseBillPreview';
import type { BillSourceDoc } from '@/module/purchases/domain/billSources';
import { useCreatePriceChange } from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import { useOrder } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

interface BillPreviewState {
  preview?: BillPreview;
  previewReady: boolean;
  previewLoading: boolean;
  previewError: boolean;
  refetch: () => Promise<{ data: BillPreview | undefined }>;
}

export const useBillPriceChange = (
  source: BillSource,
  values: BillFormValues,
  picked: BillSourceDoc[],
  pricing: BillPreviewState
) => {
  const lines = picked.flatMap((doc) => [...doc.lines, ...doc.orderLines]);
  const advanceOnly =
    source === 'ORDER' &&
    lines.length > 0 &&
    lines.every((line) => line.schedule?.kind === 'ADVANCE');
  const orderIds = [...new Set(picked.map((doc) => doc.orderId || doc.id).filter(Boolean))];
  const orderId = orderIds.length === 1 ? orderIds[0] : undefined;
  const order = useOrder(orderId);
  const mutation = useCreatePriceChange();
  const navigate = useNavigate();
  const [dialogOpened, setDialogOpened] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<PriceChangeRequest | null>(null);
  const priceChangePending =
    Boolean(pricing.preview?.priceChangePending) ||
    Boolean(pricing.preview?.pendingPriceChange) ||
    order.data?.pendingPriceChange?.status === 'PENDING_APPROVAL' ||
    submittedRequest?.status === 'PENDING_APPROVAL';
  const gate = billPriceChangeGate({
    source,
    orderIds,
    previewReady: pricing.previewReady,
    priceChangePending,
    advanceOnly,
    advanceOnlySourceEligible:
      picked.length === 1 && picked[0].advanceOnlyPriceChangeEligible === true,
    advanceOnlyPreviewEligible: pricing.preview?.advanceOnlyPriceChangeEligible === true,
  });
  const orderNumber =
    order.data?.number ?? picked.find((doc) => doc.orderNumber)?.orderNumber ?? '';
  const pendingRequest = order.data?.pendingPriceChange ?? submittedRequest;
  const requestDisabled =
    !gate.canRequest ||
    mutation.isPending ||
    order.isLoading ||
    order.isError ||
    !order.data ||
    openPriceChangeItems(order.data.items).length === 0;

  const submit = async (input: PriceChangeInput) => {
    if (!gate.canRequest || !orderId) return;
    const request = await mutation.mutateAsync({ orderId, input });
    setSubmittedRequest(request);
    setDialogOpened(false);
    navigate(routes.purchases.orderDetail.replace(':id', orderId));
  };

  const refreshStatus = async () => {
    const results = await Promise.all([pricing.refetch(), order.refetch()]);
    const nextPreview = results[0].data;
    const nextOrder = results[1].data;
    if (
      !nextPreview?.priceChangePending &&
      !nextPreview?.pendingPriceChange &&
      !nextOrder?.pendingPriceChange
    ) {
      setSubmittedRequest(null);
    }
  };

  return {
    gate,
    order,
    orderId,
    orderNumber,
    pendingRequest,
    priceChangePending,
    dialogOpened,
    setDialogOpened,
    mutation,
    requestDisabled,
    submit,
    refreshStatus,
  };
};
