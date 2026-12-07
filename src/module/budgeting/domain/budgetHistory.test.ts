import { buildBudgetHistory } from './budgetHistory';
import { historyEvent, historyLines, pendingHistoryBudget } from './budgetHistory.fixture';

describe('budget approval history', () => {
  it('keeps approved history and proposed changes attached to their own submission', () => {
    const budget = pendingHistoryBudget();
    const before = JSON.stringify(budget);
    const { items, pending } = buildBudgetHistory(budget);

    expect(items).toHaveLength(4);
    expect(items.map((item) => item.event.type)).toEqual([
      'SUBMITTED',
      'APPROVED',
      'APPROVED',
      'SUBMITTED',
    ]);
    expect(items[2]).toMatchObject({
      effective: true,
      changes: { kind: 'approved', accounts: [{ account: 'a1', difference: 2 }] },
    });
    expect(items[3]).toMatchObject({
      isRevision: true,
      changes: { kind: 'submitted', accounts: [{ account: 'a1', difference: 1999998 }] },
    });
    expect(pending).toEqual({ name: 'Chief Finance', revision: 2 });
    expect(JSON.stringify(budget)).toBe(before);
  });

  it('retains each completed cycle and moves Berlaku only after final approval', () => {
    const budget = pendingHistoryBudget();
    budget.approvalEvents!.push(historyEvent('APPROVED', 2, { levelName: 'Chief Finance' }));
    budget.approvalStage = 1;
    expect(buildBudgetHistory(budget).pending?.name).toBe('Building Manager');
    expect(buildBudgetHistory(budget).items.filter((item) => item.effective)[0].revision).toBe(1);

    budget.approvalEvents!.push(historyEvent('APPROVED', 2, { levelName: 'Building Manager' }));
    budget.status = 'APPROVED';
    budget.approvalStage = null;
    budget.approvedVersion = { ...budget.approvedVersion!, revision: 2, lines: budget.lines };
    const { items, pending } = buildBudgetHistory(budget);
    expect(items).toHaveLength(6);
    expect(
      items.filter((item) => item.changes).map((item) => item.changes?.accounts[0].difference)
    ).toEqual([2, 1999998]);
    expect(items.filter((item) => item.effective).map((item) => item.revision)).toEqual([2]);
    expect(items[3].changes).toBeUndefined();
    expect(pending).toBeNull();
  });

  it('keeps name-only revisions visible as zero account changes', () => {
    const budget = pendingHistoryBudget();
    budget.lines = historyLines(2);
    expect(buildBudgetHistory(budget).items[3].changes?.accounts).toEqual([]);
  });

  it('counts monthly reallocations even when annual totals stay the same', () => {
    const budget = pendingHistoryBudget();
    budget.lines = [{ account: 'a1', month: 2, amount: 2 }];
    expect(buildBudgetHistory(budget).items[3].changes?.accounts).toEqual([
      { account: 'a1', difference: 0 },
    ]);
  });

  it('uses the approved version rather than a rejected draft as the next comparison baseline', () => {
    const budget = pendingHistoryBudget();
    budget.approvalEvents!.push(historyEvent('REJECTED', 2, { note: 'Perbaiki' }));
    budget.history.push({
      ...budget.history[0],
      revision: 2,
      wasApproved: false,
      lines: budget.lines,
    });
    budget.revision = 3;
    budget.lines = historyLines(5);
    budget.approvalEvents!.push(historyEvent('REVISION', 3), historyEvent('SUBMITTED', 3));
    const { items } = buildBudgetHistory(budget);
    expect(items[3].changes?.accounts[0].difference).toBe(1999998);
    expect(items[5].changes?.accounts[0].difference).toBe(3);
  });
});
