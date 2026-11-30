import { PURCHASE_API } from '@/module/purchases/infrastructure/purchaseEndpoints';
import type { ApiEnvelope } from '@/module/purchases/infrastructure/purchaseDto';
import { http } from '@/module/purchases/infrastructure/purchaseHttp';

export interface OrderAdvanceCancellationResult {
  number?: string;
  purchaseOrder: { id: string };
  paymentRequest: { id: string; status: string; transactionNumber?: string };
  paymentVoucher: { id: string; status: string } | null;
}

export const cancelOrderAdvance = async (
  orderId: string,
  requestId: string,
  reason: string
): Promise<OrderAdvanceCancellationResult> =>
  (
    await http.post<ApiEnvelope<OrderAdvanceCancellationResult>>(
      PURCHASE_API.orderAdvanceCancel(orderId, requestId),
      { reason }
    )
  ).data;
