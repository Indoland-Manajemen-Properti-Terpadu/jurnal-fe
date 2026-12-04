import type {
  ProcurementInput,
  ProcurementRejectKind,
} from '@/module/purchases/domain/procurement';
import type { PurchaseRequest } from '@/module/purchases/domain/purchaseRequest';
import { PURCHASE_API } from '@/module/purchases/infrastructure/purchaseEndpoints';
import type { ApiEnvelope } from '@/module/purchases/infrastructure/purchaseDto';
import type { PurchaseRequestDto } from '@/module/purchases/infrastructure/requestDto';
import { toPurchaseRequest } from '@/module/purchases/infrastructure/requestMappers';
import { http } from '@/module/purchases/infrastructure/purchaseHttp';

const procurementCall = async (
  call: Promise<ApiEnvelope<PurchaseRequestDto>>
): Promise<PurchaseRequest> => toPurchaseRequest((await call).data);

export const saveProcurement = (id: string, input: ProcurementInput) =>
  procurementCall(
    http.put<ApiEnvelope<PurchaseRequestDto>>(PURCHASE_API.requestProcurement(id), input)
  );

export const submitProcurement = (id: string, revisionNote?: string) =>
  procurementCall(
    http.post<ApiEnvelope<PurchaseRequestDto>>(
      PURCHASE_API.requestProcurementAction(id, 'submit'),
      revisionNote === undefined ? undefined : { revisionNote }
    )
  );

export const approveProcurement = (id: string, note?: string) =>
  procurementCall(
    http.post<ApiEnvelope<PurchaseRequestDto>>(
      PURCHASE_API.requestProcurementAction(id, 'approve'),
      note ? { note } : undefined
    )
  );

export const rejectProcurement = (id: string, reason: string, rejectKind: ProcurementRejectKind) =>
  procurementCall(
    http.post<ApiEnvelope<PurchaseRequestDto>>(
      PURCHASE_API.requestProcurementAction(id, 'reject'),
      { reason, rejectKind }
    )
  );

export const createOrdersFromProcurement = (id: string) =>
  procurementCall(
    http.post<ApiEnvelope<PurchaseRequestDto>>(PURCHASE_API.requestProcurementAction(id, 'orders'))
  );
