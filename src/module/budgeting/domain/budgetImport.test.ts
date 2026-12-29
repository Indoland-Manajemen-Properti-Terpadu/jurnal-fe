import { budgetImportFileIssue, mergeBudgetImportLines } from './budgetImport';
import type { BudgetLine } from './budget';

describe('budget import editor merge', () => {
  it('replaces only touched accounts, including explicit zero, and preserves untouched accounts', () => {
    const original: BudgetLine[] = [
      { account: 'a', month: 1, amount: 12 },
      { account: 'a', month: 2, amount: 13 },
      { account: 'b', month: 1, amount: 99 },
    ];
    const imported = Array.from({ length: 12 }, (_, index) => ({
      account: 'a',
      month: index + 1,
      amount: 0,
    }));
    expect(mergeBudgetImportLines(original, imported)).toEqual([
      { account: 'b', month: 1, amount: 99 },
      ...imported,
    ]);
    expect(original[0].amount).toBe(12);
  });

  it('preserves all editor lines when the backend returns no touched accounts', () => {
    const lines = [{ account: 'a', month: 1, amount: 4 }];
    expect(mergeBudgetImportLines(lines, [])).toEqual(lines);
  });
});

describe('budget import file gate', () => {
  it('accepts xlsx and csv at 5 MB and rejects unsupported or oversized files', () => {
    expect(budgetImportFileIssue(new File(['x'], 'budget.XLSX'))).toBeNull();
    expect(budgetImportFileIssue(new File(['x'], 'budget.csv'))).toBeNull();
    expect(budgetImportFileIssue(new File(['x'], 'budget.xls'))).toBe('type');
    const large = new File(['x'], 'budget.csv');
    Object.defineProperty(large, 'size', { value: 5 * 1024 * 1024 + 1 });
    expect(budgetImportFileIssue(large)).toBe('size');
  });
});
