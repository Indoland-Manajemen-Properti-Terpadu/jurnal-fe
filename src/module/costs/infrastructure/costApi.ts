import apiClient from '@/lib/http/apiClient';
import { toApiError } from '@/lib/http/apiError';
import type {
  Expense,
  ExpenseDraftPreview,
  ExpenseDraftPreviewInput,
  ExpenseDraftInput,
  ExpenseTag,
  ExpenseDocumentRef,
  ExpenseListParams,
  ExpenseListResponse,
  ExpensePersonRef,
} from '@/module/costs/domain/expense';

const COSTS = '/v1/purchase-bills/expenses';
const NO_STORE_REQUEST = {
  adapter: 'fetch',
  fetchOptions: { cache: 'no-store' },
} as const;
type Envelope<T> = { data: T };
type IdRefDto = string | { id?: string; _id?: string; name?: string; displayName?: string } | null;

interface ExpenseDto extends Record<string, unknown> {
  id?: string;
  _id?: string;
  transactionNumber?: string;
  transactionDate?: string;
  vendorInvoiceNumber?: string;
  vendor?: IdRefDto;
  dueDate?: string | null;
  status?: string;
  statusLabel?: string;
  expenseStage?: Expense['expenseStage'];
  verifiedAt?: string | null;
  total?: number;
  subtotal?: number;
  taxAmount?: number;
  withholdingAmount?: number;
  withholdingTaxCode?: string;
  withholdingTax?: IdRefDto;
  withholdingType?: string | null;
  withholdingValue?: number;
  finalAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
  memo?: string;
  taxInvoiceNumber?: string;
  tags?: unknown[] | null;
  createdBy?: IdRefDto;
  createdByInfo?: IdRefDto;
  paymentRequestRefs?: Array<Record<string, unknown>> | null;
  items?: Array<Record<string, unknown>>;
  attachments?: Array<Record<string, unknown>>;
  paidDirect?: Record<string, unknown> | null;
  expenseReturnNote?: string;
  expenseLog?: Array<Record<string, unknown>>;
  approvalPlan?: Array<Record<string, unknown>>;
  pendingApprovers?: Expense['pendingApprovers'];
  approvalStage?: number | null;
  canDecide?: boolean;
  canVerify?: boolean;
  canReturn?: boolean;
  canEdit?: boolean;
  canSubmit?: boolean;
  canVoid?: boolean;
  isOwner?: boolean;
  journalTransaction?: IdRefDto;
}

const idRef = (value: unknown): { id: string; name: string } | null => {
  if (!value) return null;
  if (typeof value === 'string') return { id: value, name: '' };
  if (typeof value !== 'object') return null;
  const ref = value as Record<string, unknown>;
  const id = ref.id ?? ref._id;
  return typeof id === 'string' ? { id, name: String(ref.name ?? ref.displayName ?? '') } : null;
};

const taxRef = (
  value: unknown
): { id: string; name: string; rate: number; taxType?: string } | null => {
  const base = idRef(value);
  if (!base || !value || typeof value !== 'object') return base ? { ...base, rate: 0 } : null;
  const tax = value as Record<string, unknown>;
  return {
    ...base,
    rate: Number(tax.rate ?? 0),
    ...(typeof tax.taxType === 'string' ? { taxType: tax.taxType } : {}),
  };
};

const personRef = (value: unknown): ExpensePersonRef | null => {
  const base = idRef(value);
  if (!base || !value || typeof value !== 'object') return base;
  const person = value as Record<string, unknown>;
  const { role } = person;
  const roleName =
    typeof role === 'string'
      ? role
      : role && typeof role === 'object'
        ? String((role as Record<string, unknown>).name ?? '')
        : '';
  const position = String(
    person.position ?? person.positionTitle ?? person.jobTitle ?? person.designation ?? ''
  );
  const roles = Array.isArray(person.roles)
    ? person.roles.filter((name): name is string => typeof name === 'string' && name.length > 0)
    : roleName
      ? [roleName === 'superadmin' ? 'Super Admin' : roleName]
      : [];
  return { ...base, ...(position ? { position } : {}), ...(roles.length ? { roles } : {}) };
};

const accountRef = (value: unknown) => {
  if (!value || typeof value !== 'object') return null;
  const ref = value as Record<string, unknown>;
  const id = String(ref.id ?? ref._id ?? '');
  if (!id) return null;
  return {
    id,
    accountNumber: String(ref.accountNumber ?? ''),
    name: String(ref.name ?? ''),
  };
};

const fileUrl = (path: unknown): string => {
  const base = String(apiClient.defaults.baseURL ?? '').replace(/\/+$/, '');
  return `${base}/${String(path ?? '').replace(/^\/+/, '')}`;
};

const toExpense = (dto: ExpenseDto): Expense => {
  const id = String(dto.id ?? dto._id ?? '');
  const vendor = idRef(dto.vendor);
  const createdBy = personRef(dto.createdByInfo ?? dto.createdBy);
  const direct = dto.paidDirect as Record<string, unknown> | null | undefined;
  return {
    id,
    transactionNumber: String(dto.transactionNumber ?? ''),
    transactionDate: String(dto.transactionDate ?? ''),
    vendorInvoiceNumber: String(dto.vendorInvoiceNumber ?? ''),
    vendor,
    dueDate: dto.dueDate ? String(dto.dueDate) : null,
    status: String(dto.status ?? ''),
    statusLabel: String(dto.statusLabel ?? ''),
    expenseStage: dto.expenseStage ?? 'DRAFT',
    verifiedAt: dto.verifiedAt ? String(dto.verifiedAt) : null,
    total: Number(dto.total ?? 0),
    subtotal: Number(dto.subtotal ?? 0),
    taxAmount: Number(dto.taxAmount ?? 0),
    withholdingAmount: Number(dto.withholdingAmount ?? 0),
    withholdingTaxCode: String(dto.withholdingTaxCode ?? ''),
    withholdingTaxId: idRef(dto.withholdingTax)?.id ?? '',
    withholdingType: dto.withholdingType ?? null,
    withholdingValue: Number(dto.withholdingValue ?? 0),
    finalAmount: Number(dto.finalAmount ?? 0),
    paidAmount: Number(dto.paidAmount ?? 0),
    remainingAmount: Number(dto.remainingAmount ?? 0),
    memo: String(dto.memo ?? ''),
    taxInvoiceNumber: String(dto.taxInvoiceNumber ?? ''),
    tags: (dto.tags ?? [])
      .map((tag) => {
        if (typeof tag === 'string') return tag;
        if (!tag || typeof tag !== 'object') return '';
        const ref = tag as Record<string, unknown>;
        return String(ref.id ?? ref._id ?? '');
      })
      .filter(Boolean),
    createdBy,
    items: (dto.items ?? []).map((item, index) => ({
      id: String(item.id ?? item._id ?? index),
      expenseCategory: String(item.expenseCategory ?? ''),
      expenseCategoryName: String(item.expenseCategoryName ?? ''),
      expenseGross: Number(item.expenseGross ?? 0),
      expensePpn: Boolean(item.expensePpn),
      description: String(item.description ?? ''),
      account: accountRef(item.account),
      expenseTaxAccount: accountRef(item.expenseTaxAccount),
      ppnTax: taxRef(item.tax),
      withholdingTax: taxRef(item.expenseWithholdingTax),
      expenseWithholdingAmount: Number(item.expenseWithholdingAmount ?? 0),
      amount: Number(item.amount ?? 0),
      taxAmount: Number(item.taxAmount ?? 0),
    })),
    attachments: (dto.attachments ?? []).map((file, index) => ({
      id: String(file.id ?? file._id ?? index),
      name: String(file.fileName ?? file.name ?? 'File'),
      url: file.filePath ? fileUrl(file.filePath) : String(file.url ?? ''),
      mimeType: String(file.mimeType ?? ''),
    })),
    paymentRequestRefs: (dto.paymentRequestRefs ?? []).map((ref, index) => {
      const approval =
        ref.approval && typeof ref.approval === 'object'
          ? (ref.approval as Record<string, unknown>)
          : {};
      const rejectedByValue = ref.rejectedByInfo ?? approval.rejectedByInfo ?? ref.rejectedBy;
      const rejectedBy =
        rejectedByValue && typeof rejectedByValue === 'object'
          ? (rejectedByValue as Record<string, unknown>)
          : {};
      const rejectedAt = ref.rejectedAt ?? approval.rejectedAt;
      const rejectionReason = ref.rejectionReason ?? approval.rejectionReason;
      return {
        id: String(ref.id ?? ref._id ?? index),
        number: String(ref.number ?? ref.transactionNumber ?? ''),
        status: String(ref.status ?? ''),
        amount: typeof ref.amount === 'number' ? ref.amount : undefined,
        rejectedAt: typeof rejectedAt === 'string' ? rejectedAt : null,
        rejectedByName: String(
          ref.rejectedByName ?? rejectedBy.name ?? rejectedBy.displayName ?? ''
        ),
        rejectionReason: String(rejectionReason ?? ''),
      } satisfies ExpenseDocumentRef;
    }),
    paidDirect: direct
      ? {
          date: String(direct.date ?? ''),
          source: String(direct.source ?? ''),
          account: accountRef(direct.account),
        }
      : null,
    expenseReturnNote: String(dto.expenseReturnNote ?? ''),
    expenseLog: (dto.expenseLog ?? []).map((entry) => ({
      action: String(entry.action ?? ''),
      by: personRef(entry.by),
      at: String(entry.at ?? ''),
      note: String(entry.note ?? ''),
      roleName: String(entry.roleName ?? ''),
    })),
    approvalPlan: (dto.approvalPlan ?? []).map((level) => ({
      name: String(level.name ?? ''),
      mode: level.mode === 'ALL' ? 'ALL' : 'ANY',
      minAmount: 0,
      roles: (Array.isArray(level.roles) ? level.roles : []).map((role) => {
        const item = role as Record<string, unknown>;
        return { id: String(item.role ?? item.id ?? ''), name: String(item.name ?? '') };
      }),
    })),
    pendingApprovers: dto.pendingApprovers ?? [],
    approvalStage: dto.approvalStage ?? null,
    canDecide: Boolean(dto.canDecide),
    canVerify: Boolean(dto.canVerify),
    canReturn: Boolean(dto.canReturn),
    canEdit: Boolean(dto.canEdit),
    canSubmit: Boolean(dto.canSubmit),
    canVoid: Boolean(dto.canVoid),
    isOwner: Boolean(dto.isOwner),
    journalTransaction: idRef(dto.journalTransaction)?.id ?? null,
  };
};

const call = async <T>(request: () => Promise<{ data: T }>): Promise<T> => {
  try {
    return (await request()).data;
  } catch (error) {
    throw toApiError(error);
  }
};

const toDraftBody = (input: ExpenseDraftInput) => ({
  ...input,
  dueDate: input.payLater ? input.dueDate : null,
  lines: input.lines.map((line) => ({ ...line, gross: Number(line.gross || 0) })),
  paidDirect: input.payLater ? null : input.paidDirect,
});

export const listExpenses = async (
  params: ExpenseListParams = {}
): Promise<ExpenseListResponse> => {
  const { data } = await call(() =>
    apiClient.get<Envelope<Record<string, unknown>>>(COSTS, { params })
  );
  return {
    items: ((data.items as ExpenseDto[] | undefined) ?? []).map(toExpense),
    page: Number(data.page ?? 1),
    limit: Number(data.limit ?? 10),
    totalPages: Number(data.totalPages ?? 0),
    totalResults: Number(data.totalResults ?? 0),
    precision: Number(data.precision ?? 0),
    summary: (data.summary as ExpenseListResponse['summary']) ?? {
      pendingVerification: { count: 0, amount: 0 },
      pendingApproval: { count: 0, amount: 0 },
      unpaid: { count: 0, amount: 0 },
      thisMonth: 0,
    },
  };
};

export const getExpense = async (id: string): Promise<Expense> => {
  const body = await call(() => apiClient.get<Envelope<ExpenseDto>>(`${COSTS}/${id}`));
  return toExpense(body.data);
};

export type ExpenseExportType = 'pdf' | 'xlsx' | 'csv';

export const exportExpense = async (id: string, type: ExpenseExportType): Promise<Blob> => {
  const response = await apiClient.get<Blob>(`${COSTS}/${encodeURIComponent(id)}/export/${type}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const createExpenseDraft = async (input: ExpenseDraftInput): Promise<Expense> => {
  const body = await call(() => apiClient.post<Envelope<ExpenseDto>>(COSTS, toDraftBody(input)));
  return toExpense(body.data);
};

export const updateExpenseDraft = async (
  id: string,
  input: ExpenseDraftInput
): Promise<Expense> => {
  const body = await call(() =>
    apiClient.put<Envelope<ExpenseDto>>(`${COSTS}/${id}`, toDraftBody(input))
  );
  return toExpense(body.data);
};

const act = async (id: string, action: string, payload: unknown = {}): Promise<Expense> => {
  const body = await call(() =>
    apiClient.post<Envelope<ExpenseDto>>(`${COSTS}/${id}/${action}`, payload)
  );
  return toExpense(body.data);
};

export const submitExpense = (id: string) => act(id, 'submit');
export const verifyExpense = (id: string) => act(id, 'verify', {});
export const previewExpenseDraft = async (
  input: ExpenseDraftPreviewInput
): Promise<ExpenseDraftPreview> => {
  const body = await call(() =>
    apiClient.post<Envelope<ExpenseDraftPreview>>(`${COSTS}/preview`, input)
  );
  return body.data;
};
export const returnExpense = (id: string, reason: string) => act(id, 'return', { reason });
export const approveExpense = (id: string, note: string) => act(id, 'approve', { note });
export const rejectExpense = (id: string, reason: string) => act(id, 'reject', { reason });
export const cancelExpense = (id: string, reason: string) => act(id, 'cancel', { reason });

export const uploadExpenseAttachments = async (id: string, files: File[]): Promise<void> => {
  const form = new FormData();
  files.forEach((file) => form.append('attachments', file));
  await call(() => apiClient.post<Envelope<ExpenseDto>>(`${COSTS}/${id}/attachments`, form));
};

export interface LookupOption {
  id: string;
  name: string;
  contactTypes?: string[];
}

export const listExpenseTags = async (): Promise<ExpenseTag[]> => {
  const body = await call(() =>
    apiClient.get<Envelope<ExpenseTag[]>>(`${COSTS}/tags`, {
      params: { limit: 100 },
      ...NO_STORE_REQUEST,
    })
  );
  return (body.data ?? []).map(({ id, name, color }) => ({ id, name, color }));
};

export const createExpenseTag = async (name: string): Promise<ExpenseTag> => {
  const body = await call(() => apiClient.post<Envelope<ExpenseTag>>(`${COSTS}/tags`, { name }));
  return body.data;
};

export const searchExpenseContacts = async (search: string): Promise<LookupOption[]> => {
  const body = await call(() =>
    apiClient.get<
      Envelope<{
        data: Array<{
          id: string;
          displayName?: string;
          companyName?: string;
          contactType?: unknown;
        }>;
      }>
    >('/v1/contacts', {
      params: { search, limit: 50, page: 1 },
      ...NO_STORE_REQUEST,
    })
  );
  return (body.data.data ?? []).map((item) => ({
    id: item.id,
    name: item.displayName || item.companyName || '-',
    contactTypes: Array.isArray(item.contactType)
      ? item.contactType.filter((type): type is string => typeof type === 'string')
      : [],
  }));
};
