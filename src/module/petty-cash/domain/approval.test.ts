import { activeApprover, type PendingApprover } from '@/module/petty-cash/domain/approval';
import {
  allowedCountActions,
  allowedReimbursementActions,
  type PettyCashAccessProfile,
} from '@/module/petty-cash/domain/pettyCashAccess';

const right = () => ({ create: false, read: true, update: true, delete: false });
const profile = (userId: string, menus: string[]): PettyCashAccessProfile => ({
  userId,
  isSuperAdmin: false,
  rights: Object.fromEntries(menus.map((menu) => [menu, right()])),
});

const bm: PendingApprover = {
  level: '0',
  label: 'Building Manager',
  mode: 'ANY',
  roles: [{ id: 'bm', name: 'Building Manager', approved: false }],
};
const cf: PendingApprover = {
  level: '1',
  label: 'Chief Finance',
  mode: 'ANY',
  roles: [{ id: 'cf', name: 'Chief Finance', approved: false }],
};
const finance: PendingApprover = {
  level: '0',
  label: 'Finance',
  mode: 'ANY',
  roles: [{ id: 'finance', name: 'Finance', approved: false }],
};

const countApprover = profile('u-count', ['JP-PC-APR-CNT']);
const reimbursementApprover = profile('u-reimbursement', ['JP-PC-APR-RMB']);

const count = (pendingApprovers: PendingApprover[], canDecide = true) => ({
  status: 'SUBMITTED' as const,
  countedById: 'u-counter',
  custodianId: 'u-custodian',
  pendingApprovers,
  canDecide,
});

describe('activeApprover', () => {
  it('reads the first pending stage from the server', () => {
    expect(activeApprover([bm, cf])).toEqual(bm);
  });

  it('returns null when there is no pending stage', () => {
    expect(activeApprover([])).toBeNull();
  });
});

describe('staged approval of a count', () => {
  it('uses the count approval permission and server decision flag', () => {
    expect(allowedCountActions(countApprover, count([bm, cf]))).toEqual(['approve', 'reject']);
    expect(allowedCountActions(countApprover, count([finance], false))).toEqual([]);
    expect(allowedCountActions(countApprover, count([]))).toEqual([]);
  });

  it('does not substitute another document or legacy stage permission', () => {
    const reimbursementRight = profile('u-other', ['JP-PC-APR-RMB']);
    const legacyStageRight = profile('u-legacy', ['JP-PC-APR-BM']);
    expect(allowedCountActions(reimbursementRight, count([bm]))).toEqual([]);
    expect(allowedCountActions(legacyStageRight, count([bm]))).toEqual([]);
  });

  it('keeps the counter and the custodian out of the decision', () => {
    const counter = profile('u-counter', ['JP-PC-APR-CNT']);
    const custodian = profile('u-custodian', ['JP-PC-APR-CNT']);
    expect(allowedCountActions(counter, count([bm]))).toEqual([]);
    expect(allowedCountActions(custodian, count([bm]))).toEqual([]);
  });

  it('closes approve for a stale count while leaving reject available', () => {
    expect(allowedCountActions(countApprover, { ...count([bm]), isStale: true })).toEqual([
      'reject',
    ]);
  });
});

describe('staged approval of a reimbursement', () => {
  const record = (pendingApprovers: PendingApprover[], canDecide = true) => ({
    status: 'SUBMITTED' as const,
    submittedById: 'u-custodian',
    approvedById: null,
    pendingApprovers,
    canDecide,
  });

  it('uses the reimbursement approval permission and server decision flag', () => {
    expect(allowedReimbursementActions(reimbursementApprover, record([bm, cf]))).toEqual([
      'approve',
      'reject',
    ]);
    expect(allowedReimbursementActions(reimbursementApprover, record([cf], false))).toEqual([]);
    expect(allowedReimbursementActions(reimbursementApprover, record([]))).toEqual([]);
  });

  it('does not substitute the count approval permission', () => {
    expect(allowedReimbursementActions(countApprover, record([finance]))).toEqual([]);
  });

  it('does not let the submitter approve their own request', () => {
    const submitter = profile('u-custodian', ['JP-PC-APR-RMB']);
    expect(allowedReimbursementActions(submitter, record([bm, cf]))).toEqual([]);
  });
});
