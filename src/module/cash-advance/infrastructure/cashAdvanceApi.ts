import apiClient from '@/lib/http/apiClient';
import { toApiError } from '@/lib/http/apiError';
import type {
  CashAdvance,
  CashAdvanceDraft,
  CashAdvanceList,
} from '@/module/cash-advance/domain/cashAdvance';

const API = '/v1/cash-advances';
type Envelope<T> = { data: T };
type UnknownRow = Record<string, unknown>;
const idempotent = () => ({
  timeout: 120_000,
  headers: { 'Idempotency-Key': crypto.randomUUID() },
});

const ref = (value: unknown): { id: string; name: string } | null => {
  if (!value) return null;
  if (typeof value === 'string') return { id: value, name: '' };
  if (typeof value !== 'object') return null;
  const item = value as UnknownRow;
  const id = String(item.id ?? item._id ?? '');
  return id ? { id, name: String(item.name ?? item.displayName ?? item.companyName ?? '') } : null;
};

const toCashAdvance = (dto: UnknownRow): CashAdvance => ({
  id: String(dto.id ?? dto._id ?? ''),
  transactionNumber: String(dto.transactionNumber ?? ''),
  transactionDate: String(dto.transactionDate ?? ''),
  dueDate: String(dto.dueDate ?? ''),
  requester: ref(dto.requester),
  beneficiary: ref(dto.beneficiary),
  purpose: String(dto.purpose ?? ''),
  requestedAmount: Number(dto.requestedAmount ?? 0),
  approvedAmount: Number(dto.approvedAmount ?? 0),
  disbursedAmount: Number(dto.disbursedAmount ?? 0),
  usedAmount: Number(dto.usedAmount ?? 0),
  refundedAmount: Number(dto.refundedAmount ?? 0),
  reimbursementDueAmount: Number(dto.reimbursementDueAmount ?? 0),
  reimbursedAmount: Number(dto.reimbursedAmount ?? 0),
  cashOutstanding: Number(dto.cashOutstanding ?? 0),
  reimbursementOutstanding: Number(dto.reimbursementOutstanding ?? 0),
  overdue: Boolean(dto.overdue),
  status: (dto.status ?? 'DRAFT') as CashAdvance['status'],
  canEdit: Boolean(dto.canEdit),
  canCancel: Boolean(dto.canCancel),
  canVerify: Boolean(dto.canVerify),
  canReturn: Boolean(dto.canReturn),
  payoutRequests: Array.isArray(dto.payoutRequests)
    ? dto.payoutRequests.map((item) => String(ref(item)?.id ?? item))
    : [],
  reimbursementRequests: Array.isArray(dto.reimbursementRequests)
    ? dto.reimbursementRequests.map((item) => String(ref(item)?.id ?? item))
    : [],
  expenses: Array.isArray(dto.expenses)
    ? dto.expenses.map((item) => String(ref(item)?.id ?? item))
    : [],
  history: Array.isArray(dto.history)
    ? dto.history.map((entry) => {
        const item = entry as UnknownRow;
        return {
          action: String(item.action ?? ''),
          at: String(item.at ?? ''),
          note: String(item.note ?? ''),
          by: ref(item.by),
          amount: Number(item.amount ?? 0) || undefined,
        };
      })
    : [],
});

const call = async <T>(request: () => Promise<{ data: Envelope<T> }>): Promise<T> => {
  try {
    return (await request()).data.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const listCashAdvances = async (): Promise<CashAdvanceList> => {
  const body = await call(() =>
    apiClient.get<Envelope<Record<string, unknown>>>(API, { params: { page: 1, limit: 100 } })
  );
  const rows = (body.results as UnknownRow[] | undefined) ?? [];
  return {
    results: rows.map(toCashAdvance),
    page: Number(body.page ?? 1),
    limit: Number(body.limit ?? 100),
    totalPages: Number(body.totalPages ?? 0),
    totalResults: Number(body.totalResults ?? 0),
  };
};

export const getCashAdvance = async (id: string): Promise<CashAdvance> =>
  toCashAdvance(await call(() => apiClient.get<Envelope<UnknownRow>>(`${API}/${id}`)));

export const createCashAdvance = async (input: CashAdvanceDraft): Promise<CashAdvance> =>
  toCashAdvance(await call(() => apiClient.post<Envelope<UnknownRow>>(API, input, idempotent())));

export const updateCashAdvance = async (
  id: string,
  input: CashAdvanceDraft
): Promise<CashAdvance> =>
  toCashAdvance(
    await call(() => apiClient.put<Envelope<UnknownRow>>(`${API}/${id}`, input, idempotent()))
  );

export const actOnCashAdvance = async (
  id: string,
  action: string,
  body: UnknownRow = {}
): Promise<CashAdvance> =>
  toCashAdvance(
    await call(() =>
      apiClient.post<Envelope<UnknownRow>>(`${API}/${id}/${action}`, body, idempotent())
    )
  );

export const createCashAdvancePaymentRequest = async (
  id: string,
  input: { paymentSchedule: string; depositAccount: string; memo?: string },
  reimbursement = false
) =>
  call(() =>
    apiClient.post<Envelope<UnknownRow>>(
      `${API}/${id}/${reimbursement ? 'reimbursement-request' : 'payout-request'}`,
      input,
      idempotent()
    )
  );

export const refundCashAdvance = async (
  id: string,
  input: { transactionDate: string; account: string; amount: number; memo?: string }
) => actOnCashAdvance(id, 'refunds', input as unknown as UnknownRow);

export const eligibleCashAdvancesForExpense = async (): Promise<CashAdvance[]> => {
  const rows = await call<UnknownRow[]>(() =>
    apiClient.get<Envelope<UnknownRow[]>>(`${API}/eligible-for-expense`)
  );
  return rows.map(toCashAdvance);
};
