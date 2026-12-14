import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import {
  createCashAdvance,
  createCashAdvancePaymentRequest,
  getCashAdvance,
} from './cashAdvanceApi';

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/http/apiClient', () => ({ default: http }));

const advanceDto = {
  id: 'ca-1',
  transactionNumber: 'CA/202612/0001',
  transactionDate: '2026-12-09T00:00:00.000Z',
  dueDate: '2026-12-20T00:00:00.000Z',
  requester: { id: 'user-1', name: 'Staff' },
  beneficiary: { id: 'contact-1', name: 'Staff' },
  purpose: 'Operational supplies',
  requestedAmount: 1000,
  approvedAmount: 900,
  disbursedAmount: 900,
  usedAmount: 500,
  refundedAmount: 100,
  reimbursementDueAmount: 100,
  reimbursedAmount: 0,
  cashOutstanding: 300,
  reimbursementOutstanding: 100,
  overdue: false,
  status: 'SETTLING',
  canEdit: false,
  canCancel: false,
  history: [
    {
      action: 'DISBURSED',
      at: '2026-12-10T00:00:00.000Z',
      note: '',
      by: { id: 'finance-1', name: 'Finance' },
    },
  ],
};
const response = (data: unknown) => ({ data: { data } });

describe('cash advance API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('crypto', { randomUUID: () => 'cash-advance-key' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps cash advance balances and requester editing rights', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(response(advanceDto) as never);
    await expect(getCashAdvance('ca-1')).resolves.toMatchObject({
      id: 'ca-1',
      cashOutstanding: 300,
      reimbursementOutstanding: 100,
      beneficiary: { id: 'contact-1', name: 'Staff' },
      canEdit: false,
      canCancel: false,
      history: [{ action: 'DISBURSED', by: { id: 'finance-1', name: 'Finance' } }],
    });
  });

  it('uses idempotency keys for creation and direct reimbursement requests', async () => {
    vi.mocked(apiClient.post).mockResolvedValue(response(advanceDto) as never);
    await createCashAdvance({
      transactionDate: '2026-12-09',
      dueDate: '2026-12-20',
      beneficiary: 'contact-1',
      purpose: 'Operational supplies',
      requestedAmount: 1000,
    });
    await createCashAdvancePaymentRequest(
      'ca-1',
      { paymentSchedule: '2026-12-15', depositAccount: 'bank-1' },
      true
    );

    const [createUrl, , createConfig] = vi.mocked(apiClient.post).mock.calls[0] as [
      string,
      unknown,
      { headers: Record<string, string> },
    ];
    const [reimbursementUrl, reimbursementBody, reimbursementConfig] = vi.mocked(apiClient.post)
      .mock.calls[1] as [string, unknown, { headers: Record<string, string> }];
    expect(createUrl).toBe('/v1/cash-advances');
    expect(createConfig.headers['Idempotency-Key']).toBe('cash-advance-key');
    expect(reimbursementUrl).toBe('/v1/cash-advances/ca-1/reimbursement-request');
    expect(reimbursementBody).toEqual({ paymentSchedule: '2026-12-15', depositAccount: 'bank-1' });
    expect(reimbursementConfig.headers['Idempotency-Key']).toBe('cash-advance-key');
  });
});
