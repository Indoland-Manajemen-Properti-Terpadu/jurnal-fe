import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { AttachmentKind } from '@/module/purchases/domain/purchaseCommon';
import type { PayInput, PaymentVoucherInput } from '@/module/purchases/domain/paymentForm';
import type {
  PaymentRequestInput,
  PaymentRequestUpdate,
} from '@/module/purchases/domain/paymentRequest';
import type { RefundInput } from '@/module/purchases/domain/returnForm';
import type {
  ProcurementInput,
  ProcurementRejectKind,
} from '@/module/purchases/domain/procurement';
import {
  approveProcurement,
  createOrdersFromProcurement,
  rejectProcurement,
  saveProcurement,
  submitProcurement,
} from '@/module/purchases/infrastructure/procurementApi';
import type { PriceChangeInput } from '@/module/purchases/domain/purchasePriceChanges';
import {
  approveOrderAdvanceCancellation,
  cancelOrderAdvance,
  cancelOrderAdvanceRequest,
  rejectOrderAdvanceCancellation,
} from '@/module/purchases/infrastructure/purchaseAdvanceApi';
import { createPaymentRequestWithAttachments } from '@/module/purchases/infrastructure/paymentRequestCreateApi';
import type {
  CreditApplicationInput,
  GoodsReceiptInput,
  ReceiptResubmitInput,
  OrderDraftInput,
  PurchaseBillInput,
  PurchaseRequestInput,
  PurchaseReturnInput,
  SendOrderInput,
} from '@/module/purchases/domain/purchaseInputs';
import { toApiError } from '@/lib/http/apiError';
import * as api from '@/module/purchases/infrastructure/purchaseApi';
import { createTag } from '@/module/purchases/infrastructure/purchaseLookupApi';
import { purchaseKeys } from '@/module/purchases/presentation/hooks/purchaseKeys';
import { usePurchaseNotifier } from '@/module/purchases/presentation/hooks/usePurchaseNotifier';
import { usePurchaseScope } from '@/module/purchases/presentation/hooks/usePurchaseScope';
import {
  approvePriceChange,
  createPriceChange,
  rejectPriceChange,
} from '@/module/purchases/infrastructure/purchasePriceChangeApi';

/**
 * One purchasing action. Documents feed each other (a receipt changes the order, a payment the
 * bill and the aging report), so any success refreshes every purchasing query; a failure also
 * refreshes, because the refusal often means the document moved on in the meantime.
 * A pending mutation blocks a second submit; amounts are never applied optimistically.
 */
const resultNumber = (result: unknown): string | undefined => {
  if (typeof result !== 'object' || result === null || !('number' in result)) return undefined;
  return typeof result.number === 'string' ? result.number : undefined;
};

const useAction = <Variables, Result>(
  successKey: string,
  run: (variables: Variables) => Promise<Result>,
  onDone?: (result: Result) => void,
  /** An error the screen answers itself (a question to confirm); no failure message is shown for it. */
  isHandled?: (error: unknown) => boolean
) => {
  const client = useQueryClient();
  const scope = usePurchaseScope();
  const notify = usePurchaseNotifier();
  const refresh = () => client.invalidateQueries({ queryKey: purchaseKeys.all(scope) });
  return useMutation<Result, unknown, Variables>({
    mutationFn: run,
    onSuccess: async (result) => {
      await refresh();
      notify.success(successKey, resultNumber(result));
      onDone?.(result);
    },
    onError: async (error) => {
      if (!isHandled?.(error)) notify.failure(error);
      await refresh();
    },
  });
};

/** The screen shows a refusal by a stock count itself, with a link to the count, so no toast. */
const isOpnameBlock = (error: unknown) => Boolean(toApiError(error).blockingOpname);

type WithId = { id: string };
type WithReason = WithId & { reason: string };
type Doc = { number: string };

export const useCreatePurchaseTag = () =>
  useAction('tagCreated', (name: string) => createTag(name));

/* ---------- Purchase request (FPPBJ) ---------- */
export const useCreateRequest = (onDone?: (doc: WithId & Doc) => void) =>
  useAction('created', (input: PurchaseRequestInput) => api.createRequest(input), onDone);
export const useUpdateRequest = (onDone?: (doc: WithId & Doc) => void) =>
  useAction(
    'updated',
    ({ id, input }: WithId & { input: PurchaseRequestInput }) => api.updateRequest(id, input),
    onDone
  );
export const useSubmitRequest = () =>
  useAction('submitted', ({ id }: WithId) => api.submitRequest(id));
export const useVerifyRequest = () =>
  useAction('requestVerified', ({ id }: WithId) => api.verifyRequest(id));
export const useReturnRequest = () =>
  useAction('requestReturned', ({ id, note }: WithId & { note: string }) =>
    api.returnRequest(id, note)
  );
export const useCancelRequest = () =>
  useAction('cancelled', ({ id, reason }: WithReason) => api.cancelRequest(id, reason));

/* ---------- Procurement ---------- */
export const useSaveProcurement = () =>
  useAction('procurementSaved', ({ id, input }: WithId & { input: ProcurementInput }) =>
    saveProcurement(id, input)
  );
export const useSubmitProcurement = () =>
  useAction('procurementSubmitted', ({ id, revisionNote }: WithId & { revisionNote?: string }) =>
    submitProcurement(id, revisionNote)
  );
export const useApproveProcurement = () =>
  useAction('procurementApproved', ({ id, note }: WithId & { note?: string }) =>
    approveProcurement(id, note)
  );
export const useRejectProcurement = () =>
  useAction(
    'procurementRejected',
    ({ id, reason, rejectKind }: WithReason & { rejectKind: ProcurementRejectKind }) =>
      rejectProcurement(id, reason, rejectKind)
  );
export const useCreateOrdersFromProcurement = () =>
  useAction('ordersCreated', ({ id }: WithId) => createOrdersFromProcurement(id));

/* ---------- Purchase order ---------- */
export const useUpdateOrder = (onDone?: (doc: WithId & Doc) => void) =>
  useAction(
    'updated',
    ({ id, input }: WithId & { input: OrderDraftInput }) => api.updateOrder(id, input),
    onDone
  );
export const useSendOrder = () =>
  useAction('orderSent', ({ id, input }: WithId & { input: SendOrderInput }) =>
    api.sendOrder(id, input)
  );
export const useCloseOrder = () =>
  useAction('closed', ({ id, note }: WithId & { note: string }) => api.closeOrder(id, note));
export const useVoidOrder = () =>
  useAction('voided', ({ id, reason }: WithReason) => api.voidOrder(id, reason));
export const useCancelOrderAdvance = (onDone?: () => void) =>
  useAction(
    'advanceCancellationRequested',
    ({ orderId, reason }: { orderId: string; reason: string }) =>
      cancelOrderAdvance(orderId, reason),
    onDone
  );
export const useApproveOrderAdvanceCancellation = () =>
  useAction('approved', ({ orderId, note }: { orderId: string; note?: string }) =>
    approveOrderAdvanceCancellation(orderId, note)
  );
export const useRejectOrderAdvanceCancellation = () =>
  useAction('rejected', ({ orderId, reason }: { orderId: string; reason: string }) =>
    rejectOrderAdvanceCancellation(orderId, reason)
  );
export const useCancelAdvanceRequest = (onDone?: () => void) =>
  useAction(
    'cancelled',
    ({ orderId, requestId, reason }: { orderId: string; requestId: string; reason: string }) =>
      cancelOrderAdvanceRequest(orderId, requestId, reason),
    onDone
  );

export const useCreatePriceChange = () =>
  useAction(
    'priceChangeRequested',
    ({ orderId, input }: { orderId: string; input: PriceChangeInput }) =>
      createPriceChange(orderId, input)
  );
export const useApprovePriceChange = () =>
  useAction(
    'priceChangeApproved',
    ({ id, approvalStage, note }: WithId & { approvalStage: number; note?: string }) =>
      approvePriceChange(id, approvalStage, note)
  );
export const useRejectPriceChange = () =>
  useAction(
    'priceChangeRejected',
    ({ id, approvalStage, reason }: WithId & { approvalStage: number; reason: string }) =>
      rejectPriceChange(id, approvalStage, reason)
  );

/* ---------- Goods receipt ---------- */
export const useCreateReceipt = (onDone?: (doc: WithId & Doc) => void) =>
  useAction(
    'received',
    (input: GoodsReceiptInput) => api.createReceipt(input),
    onDone,
    isOpnameBlock
  );
export const useApproveReceipt = () =>
  useAction('receiptApproved', ({ id, note }: WithId & { note?: string }) =>
    api.approveReceipt(id, note)
  );
export const useRejectReceipt = () =>
  useAction('receiptRejected', ({ id, reason }: WithReason) => api.rejectReceipt(id, reason));
export const useResubmitReceipt = () =>
  useAction('receiptResubmitted', ({ id, input }: WithId & { input: ReceiptResubmitInput }) =>
    api.resubmitReceipt(id, input)
  );
export const useVoidReceipt = () =>
  useAction(
    'voided',
    ({ id, reason }: WithReason) => api.voidReceipt(id, reason),
    undefined,
    isOpnameBlock
  );

/* ---------- Bill ---------- */
export const useCreateBill = (
  onDone?: (doc: WithId & Doc) => void,
  isHandled?: (error: unknown) => boolean
) => useAction('created', (input: PurchaseBillInput) => api.createBill(input), onDone, isHandled);
export const useVerifyBill = (isHandled?: (error: unknown) => boolean) =>
  useAction(
    'verified',
    ({ id, acknowledgeVariance }: WithId & { acknowledgeVariance: boolean }) =>
      api.verifyBill(id, acknowledgeVariance),
    undefined,
    isHandled
  );
/** Sends the vendor invoice and the tax invoice chosen on the bill form to the saved bill. */
export const useUploadBillFiles = () =>
  useAction('uploaded', async ({ id, files }: WithId & { files: api.BillFiles }) => {
    await api.uploadBillFiles(id, files);
    return {} as { number?: string };
  });
export const useVoidBill = () =>
  useAction('voided', ({ id, reason }: WithReason) => api.voidBill(id, reason));
export const useApplyCredit = () =>
  useAction(
    'creditApplied',
    async ({ billId, input }: { billId: string; input: CreditApplicationInput }) => {
      await api.applyCredit(billId, input);
      return {} as { number?: string };
    }
  );
export const useVoidCreditApplication = () =>
  useAction(
    'creditVoided',
    async ({
      billId,
      applicationId,
      reason,
    }: {
      billId: string;
      applicationId: string;
      reason: string;
    }) => {
      await api.voidCreditApplication(billId, applicationId, reason);
      return {} as { number?: string };
    }
  );

/* ---------- Payment Request ---------- */
export const useCreatePaymentRequest = (onDone?: (doc: WithId & Doc) => void) =>
  useAction('created', (input: PaymentRequestInput) => api.createPaymentRequest(input), onDone);
export const useCreatePaymentRequestWithAttachments = (onDone?: (doc: WithId & Doc) => void) =>
  useAction(
    'created',
    ({ input, files }: { input: PaymentRequestInput; files: File[] }) =>
      createPaymentRequestWithAttachments(input, files),
    onDone
  );
export const useUpdatePaymentRequest = (onDone?: (doc: WithId & Doc) => void) =>
  useAction(
    'updated',
    ({ id, input }: WithId & { input: PaymentRequestUpdate }) =>
      api.updatePaymentRequest(id, input),
    onDone
  );
export const useSubmitPaymentRequest = () =>
  useAction('submitted', ({ id }: WithId) => api.submitPaymentRequest(id));
export const useApprovePaymentRequest = () =>
  useAction('approved', ({ id, note }: WithId & { note?: string }) =>
    api.approvePaymentRequest(id, note)
  );
export const useRejectPaymentRequest = () =>
  useAction('rejected', ({ id, reason }: WithReason) => api.rejectPaymentRequest(id, reason));
export const useCancelPaymentRequest = () =>
  useAction('cancelled', ({ id, reason }: WithReason) => api.cancelPaymentRequest(id, reason));

/* ---------- Payment voucher ---------- */
export const useCreatePayment = (
  onDone?: (doc: WithId & Doc) => void,
  /** An error the screen shows itself, so no toast is made for it. */
  isHandled?: (error: unknown) => boolean
) =>
  useAction('created', (input: PaymentVoucherInput) => api.createPayment(input), onDone, isHandled);
/** One voucher per vendor of a request with several vendors, issued together. */
export const useCreatePaymentsByVendor = (
  onDone?: (docs: { id: string }[]) => void,
  isHandled?: (error: unknown) => boolean
) => {
  const client = useQueryClient();
  const scope = usePurchaseScope();
  const notify = usePurchaseNotifier();
  return useMutation<{ id: string; number: string }[], unknown, PaymentVoucherInput>({
    mutationFn: async (input) =>
      (await api.createPaymentsByVendor(input)).map((doc) => ({ id: doc.id, number: doc.number })),
    onSuccess: async (docs) => {
      await client.invalidateQueries({ queryKey: purchaseKeys.all(scope) });
      notify.success('created', docs.map((doc) => doc.number).join(', '));
      onDone?.(docs);
    },
    onError: async (error) => {
      if (!isHandled?.(error)) notify.failure(error);
      await client.invalidateQueries({ queryKey: purchaseKeys.all(scope) });
    },
  });
};
export const usePayVoucher = () =>
  useAction('paid', ({ id, input, proofFiles }: WithId & { input: PayInput; proofFiles: File[] }) =>
    api.payVoucher(id, input, proofFiles)
  );
export const useSubmitPayment = () =>
  useAction('submitted', ({ id }: WithId) => api.submitPayment(id));
export const useApprovePayment = () =>
  useAction('approved', ({ id, note }: WithId & { note?: string }) => api.approvePayment(id, note));
export const useRejectPayment = () =>
  useAction('rejected', ({ id, reason }: WithReason) => api.rejectPayment(id, reason));
export const useIssuePayment = () => useAction('issued', ({ id }: WithId) => api.issuePayment(id));
export const useVoidPayment = () =>
  useAction('voided', ({ id, reason }: WithReason) => api.voidPayment(id, reason));

/* ---------- Return ---------- */
export const useCreateReturn = (onDone?: (doc: WithId & Doc) => void) =>
  useAction('created', (input: PurchaseReturnInput) => api.createReturn(input), onDone);
export const usePostReturn = () => useAction('posted', ({ id }: WithId) => api.postReturn(id));
export const useRefundReturn = () =>
  useAction('refunded', ({ id, input }: WithId & { input: RefundInput }) =>
    api.refundReturn(id, input)
  );
export const useVoidReturn = () =>
  useAction('voided', ({ id, reason }: WithReason) => api.voidReturn(id, reason));

/* ---------- Files ---------- */
export const useUploadAttachments = () =>
  useAction(
    'uploaded',
    async ({
      target,
      id,
      files,
      requestFile,
      quoteId,
      kind,
    }: {
      target: api.AttachmentTarget;
      id: string;
      files: File[];
      /** On an FPPBJ: the request itself, its IOM memo or one quote. */
      requestFile?: api.RequestFileTarget;
      quoteId?: string;
      /** On a bill: which file this is; one active file per kind. */
      kind?: AttachmentKind;
    }) => {
      await api.uploadAttachments(target, id, files, requestFile, quoteId, kind);
      return {} as { number?: string };
    }
  );
