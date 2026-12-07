import { PURCHASE_API } from '@/module/purchases/infrastructure/purchaseEndpoints';
import type { ApiEnvelope } from '@/module/purchases/infrastructure/purchaseDto';
import { http } from '@/module/purchases/infrastructure/purchaseHttp';

export interface OrderAdvanceCancellationResult {
  purchaseOrder: string;
  paymentRequest: { _id: string; status: 'CANCELLED'; cancelReason?: string };
  paymentVoucher: { _id: string; status: 'VOID' } | null;
}

export const cancelOrderAdvance = async (orderId: string, reason: string): Promise<unknown> =>
  (await http.post<ApiEnvelope<unknown>>(PURCHASE_API.orderAdvanceCancel(orderId), { reason }))
    .data;

export const approveOrderAdvanceCancellation = async (
  orderId: string,
  note?: string
): Promise<unknown> =>
  (
    await http.post<ApiEnvelope<unknown>>(
      PURCHASE_API.orderAdvanceCancelApprove(orderId),
      note ? { note } : {}
    )
  ).data;

export const rejectOrderAdvanceCancellation = async (
  orderId: string,
  reason: string
): Promise<unknown> =>
  (
    await http.post<ApiEnvelope<unknown>>(PURCHASE_API.orderAdvanceCancelReject(orderId), {
      reason,
    })
  ).data;

export const cancelOrderAdvanceRequest = async (
  orderId: string,
  requestId: string,
  reason: string
): Promise<OrderAdvanceCancellationResult> =>
  (
    await http.post<ApiEnvelope<OrderAdvanceCancellationResult>>(
      PURCHASE_API.orderAdvanceRequestCancel(orderId, requestId),
      { reason }
    )
  ).data;
