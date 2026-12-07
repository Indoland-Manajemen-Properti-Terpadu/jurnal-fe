import { applyAccountBudgetAction } from './budgetDraft';
import type { BudgetLine } from './budget';

const group = (amounts: number[]): BudgetLine[] =>
  amounts.map((amount, index) => ({ account: 'revenue', month: index + 1, amount }));

describe('budget editor account actions', () => {
  it('copies January and restores the approved monthly values', () => {
    const approved = group([100, 50, ...Array(10).fill(0)]);
    const copied = applyAccountBudgetAction(approved, 0, 'copyJanuary', approved, 2);
    expect(copied.map((line) => line.amount)).toEqual(Array(12).fill(100));
    expect(applyAccountBudgetAction(copied, 0, 'restore', approved, 2)).toEqual(approved);
  });

  it('spreads an annual amount without losing cents', () => {
    const initial = group([1, ...Array(11).fill(0)]);
    const spread = applyAccountBudgetAction(initial, 0, 'spread', [], 2);
    expect(spread.reduce((sum, line) => sum + Math.round(line.amount * 100), 0)).toBe(100);
    expect(spread[0].amount).toBe(0.09);
  });
});
