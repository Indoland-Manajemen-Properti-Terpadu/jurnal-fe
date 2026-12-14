export type ExpenseStage =
  | 'DRAFT'
  | 'PENDING_VERIFICATION'
  | 'RETURNED'
  | 'PENDING_APPROVAL'
  | 'REJECTED'
  | 'POSTED'
  | 'CANCELLED';

export type ExpenseStatusFilter =
  | 'pending_verification'
  | 'pending_approval'
  | 'returned'
  | 'rejected'
  | 'cancelled'
  | 'overdue'
  | 'unpaid'
  | 'paid';

export interface ExpenseCategory {
  id: string;
  name: string;
  accountNumber: string;
  labelId: string;
  labelEn: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  {
    id: 'listrik',
    name: 'Listrik',
    accountNumber: '5-10001',
    labelId: 'Listrik',
    labelEn: 'Electricity',
  },
  {
    id: 'air-pam',
    name: 'Air PAM',
    accountNumber: '5-10002',
    labelId: 'Air PAM',
    labelEn: 'Water utility',
  },
  {
    id: 'internet-telepon',
    name: 'Internet & telepon',
    accountNumber: '6-20003',
    labelId: 'Internet & telepon',
    labelEn: 'Internet & phone',
  },
  {
    id: 'kebersihan-chemical',
    name: 'Kebersihan & chemical',
    accountNumber: '6-40001',
    labelId: 'Kebersihan & chemical',
    labelEn: 'Cleaning & chemicals',
  },
  {
    id: 'keamanan',
    name: 'Keamanan',
    accountNumber: '6-40002',
    labelId: 'Keamanan',
    labelEn: 'Security',
  },
  {
    id: 'pest-control',
    name: 'Pest control',
    accountNumber: '6-40004',
    labelId: 'Pest control',
    labelEn: 'Pest control',
  },
  {
    id: 'pembuangan-sampah',
    name: 'Pembuangan sampah',
    accountNumber: '6-40005',
    labelId: 'Pembuangan sampah',
    labelEn: 'Waste disposal',
  },
  {
    id: 'perbaikan-fasilitas',
    name: 'Perbaikan fasilitas gedung',
    accountNumber: '6-30012',
    labelId: 'Perbaikan fasilitas gedung',
    labelEn: 'Building repairs',
  },
  {
    id: 'konsultan-notaris',
    name: 'Konsultan, notaris, perizinan',
    accountNumber: '6-40006',
    labelId: 'Konsultan, notaris, perizinan',
    labelEn: 'Consultants, notary & permits',
  },
  {
    id: 'sewa-peralatan',
    name: 'Sewa peralatan',
    accountNumber: '6-60000',
    labelId: 'Sewa peralatan',
    labelEn: 'Equipment rental',
  },
  {
    id: 'langganan-software',
    name: 'Langganan software',
    accountNumber: '6-60001',
    labelId: 'Langganan software',
    labelEn: 'Software subscriptions',
  },
  {
    id: 'atk-perlengkapan',
    name: 'ATK & perlengkapan kantor',
    accountNumber: '6-60003',
    labelId: 'ATK & perlengkapan kantor',
    labelEn: 'Office supplies',
  },
  {
    id: 'transport',
    name: 'Transport (BBM, parkir, tol)',
    accountNumber: '6-20005',
    labelId: 'Transport (BBM, parkir, tol)',
    labelEn: 'Transport (fuel, parking, tolls)',
  },
  {
    id: 'konsumsi-rumah-tangga',
    name: 'Konsumsi & rumah tangga kantor',
    accountNumber: '6-20006',
    labelId: 'Konsumsi & rumah tangga kantor',
    labelEn: 'Office meals & household supplies',
  },
  {
    id: 'retribusi-pajak',
    name: 'Retribusi & pajak lainnya',
    accountNumber: '6-60005',
    labelId: 'Retribusi & pajak lainnya',
    labelEn: 'Levies & other taxes',
  },
];

export interface ExpenseLineInput {
  category: string;
  description: string;
  gross: number | '';
  account: string;
  ppn: boolean;
}

export interface ExpenseDraftInput {
  vendor: string;
  transactionDate: string;
  vendorInvoiceNumber: string;
  payLater: boolean;
  dueDate: string;
  paidDirect: { date: string; source: string; account: string } | null;
  cashAdvance?: string;
  lines: ExpenseLineInput[];
  withholdingTaxId: string;
  taxInvoiceNumber: string;
  memo: string;
  tags: string[];
}

export interface ExpenseAccountRef {
  id: string;
  accountNumber: string;
  name: string;
}

export interface ExpenseTag {
  id: string;
  name: string;
  color?: string;
}

export interface ExpenseAttachment {
  id: string;
  name: string;
  url: string;
  mimeType: string;
}

export interface ExpenseDocumentRef {
  id: string;
  number: string;
  status: string;
  amount?: number;
  rejectedAt?: string | null;
  rejectedByName?: string;
  rejectionReason?: string;
}

export const latestRejectedPaymentRequest = (
  requests: readonly ExpenseDocumentRef[]
): ExpenseDocumentRef | null =>
  requests.reduce<ExpenseDocumentRef | null>((latest, request) => {
    if (request.status !== 'REJECTED') return latest;
    if (!latest || (request.rejectedAt ?? '').localeCompare(latest.rejectedAt ?? '') > 0) {
      return request;
    }
    return latest;
  }, null);

export interface ExpenseLine {
  id: string;
  expenseCategory: string;
  expenseCategoryName: string;
  expenseGross: number;
  expensePpn: boolean;
  description: string;
  account: ExpenseAccountRef | null;
  expenseTaxAccount: ExpenseAccountRef | null;
  amount: number;
  taxAmount: number;
}

export interface ExpensePersonRef {
  id: string;
  name: string;
  position?: string;
  roles?: string[];
}

export interface ExpenseLogEntry {
  action: string;
  by: ExpensePersonRef | null;
  at: string;
  note: string;
  roleName?: string;
}

export interface Expense {
  id: string;
  transactionNumber: string;
  transactionDate: string;
  vendorInvoiceNumber: string;
  vendor: { id: string; name: string } | null;
  dueDate: string | null;
  status: string;
  statusLabel: string;
  expenseStage: ExpenseStage;
  verifiedAt: string | null;
  total: number;
  subtotal: number;
  taxAmount: number;
  withholdingAmount: number;
  withholdingTaxCode: string;
  withholdingTaxId: string;
  withholdingType: string | null;
  withholdingValue: number;
  finalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  memo: string;
  taxInvoiceNumber: string;
  tags: string[];
  createdBy: ExpensePersonRef | null;
  items: ExpenseLine[];
  attachments: ExpenseAttachment[];
  paymentRequestRefs: ExpenseDocumentRef[];
  paidDirect: { date: string; source: string; account: ExpenseAccountRef | null } | null;
  cashAdvance?: { id: string; name: string } | null;
  cashAdvanceUsedAmount?: number;
  employeePayableAmount?: number;
  expenseReturnNote: string;
  expenseLog: ExpenseLogEntry[];
  approvalPlan: Array<{
    name: string;
    mode: 'ANY' | 'ALL';
    minAmount: number;
    roles: Array<{ id: string; name: string }>;
  }>;
  pendingApprovers: Array<{
    level: number;
    name: string;
    roles: Array<{ id: string; name: string; approved: boolean }>;
  }>;
  approvalStage: number | null;
  canDecide: boolean;
  canVerify: boolean;
  canReturn: boolean;
  canEdit: boolean;
  canSubmit: boolean;
  canVoid: boolean;
  isOwner: boolean;
  journalTransaction: string | null;
}

export const expenseStatusKey = (expense: Expense): string => {
  if (expense.expenseStage !== 'POSTED') return expense.expenseStage;
  if (expense.status === 'PAID' || expense.remainingAmount <= 0) return 'paid';
  const dueDate = expense.dueDate?.slice(0, 10);
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  if (dueDate && dueDate < today) return 'overdue';
  return expense.status === 'PARTIAL_PAID' || expense.paidAmount > 0 ? 'partial' : 'unpaid';
};

export interface ExpenseListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ExpenseStatusFilter;
  category?: string;
  tag?: string;
  startDate?: string;
  endDate?: string;
  bookedThisMonth?: boolean;
}

export interface ExpenseListResponse {
  items: Expense[];
  page: number;
  limit: number;
  totalPages: number;
  totalResults: number;
  precision: number;
  summary: {
    pendingVerification: { count: number; amount: number };
    pendingApproval: { count: number; amount: number };
    unpaid: { count: number; amount: number };
    thisMonth: number;
  };
}

export interface ExpenseDraftPreviewInput {
  lines: Array<{ gross: number; ppn: boolean }>;
  withholdingTaxId: string;
}

export interface ExpenseDraftPreview {
  lines: Array<{ gross: number; amount: number; taxAmount: number }>;
  subtotal: number;
  taxAmount: number;
  total: number;
  withholdingAmount: number;
  finalAmount: number;
  precision: number;
}

export const emptyExpenseDraft = (today: string): ExpenseDraftInput => ({
  vendor: '',
  transactionDate: today,
  vendorInvoiceNumber: '',
  payLater: true,
  dueDate: '',
  paidDirect: null,
  cashAdvance: '',
  lines: [{ category: '', description: '', gross: '', account: '', ppn: false }],
  withholdingTaxId: '',
  taxInvoiceNumber: '',
  memo: '',
  tags: [],
});

export const expenseDraftFrom = (expense: Expense): ExpenseDraftInput => ({
  vendor: expense.vendor?.id ?? '',
  transactionDate: expense.transactionDate.slice(0, 10),
  vendorInvoiceNumber: expense.vendorInvoiceNumber,
  payLater: !expense.paidDirect && !expense.cashAdvance,
  dueDate: expense.paidDirect || expense.cashAdvance ? '' : (expense.dueDate?.slice(0, 10) ?? ''),
  cashAdvance: expense.cashAdvance?.id ?? '',
  paidDirect: expense.paidDirect
    ? {
        date: expense.paidDirect.date.slice(0, 10),
        source: expense.paidDirect.source,
        account: expense.paidDirect.account?.id ?? '',
      }
    : null,
  lines: expense.items.map((item) => ({
    category: item.expenseCategory,
    description: item.description,
    gross: item.expenseGross,
    account: item.account?.id ?? '',
    ppn: item.expensePpn,
  })),
  withholdingTaxId: expense.withholdingTaxId,
  taxInvoiceNumber: expense.taxInvoiceNumber,
  memo: expense.memo,
  tags: expense.tags,
});

export const expenseCategoryLabel = (categoryId: string, language: string): string => {
  const category = EXPENSE_CATEGORIES.find((item) => item.id === categoryId);
  return category ? (language === 'en' ? category.labelEn : category.labelId) : categoryId;
};
