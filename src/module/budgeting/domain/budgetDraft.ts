import type { Budget, BudgetAccount, BudgetLine } from './budget';

export const emptyAccount = (): BudgetLine[] =>
  Array.from({ length: 12 }, (_, index) => ({ account: '', month: index + 1, amount: 0 }));

export const amountUnits = (value: number, precision: number) => {
  const [whole, fraction = ''] = String(value).split('.');
  return (
    Number(whole) * 10 ** precision + Number(fraction.padEnd(precision, '0').slice(0, precision))
  );
};
export const sumAmounts = (values: number[], precision: number) =>
  values.reduce(
    (sum, value) => sum + (Number.isFinite(value) ? amountUnits(value, precision) : 0),
    0
  ) /
  10 ** precision;

export type AccountBudgetAction =
  | 'spread'
  | 'copyJanuary'
  | 'increase5'
  | 'increase10'
  | 'decrease5'
  | 'restore';

export function applyAccountBudgetAction(
  lines: BudgetLine[],
  groupIndex: number,
  action: AccountBudgetAction,
  approved: BudgetLine[],
  precision: number
): BudgetLine[] {
  const group = lines.slice(groupIndex * 12, groupIndex * 12 + 12);
  const annual = sumAmounts(
    group.map((line) => line.amount),
    precision
  );
  const spread = splitAnnual(annual, precision);
  return lines.map((line, index) => {
    if (Math.floor(index / 12) !== groupIndex) return line;
    const month = index % 12;
    const original = approved.find(
      (saved) => saved.account === line.account && saved.month === line.month
    );
    const amount =
      action === 'spread'
        ? spread[month]
        : action === 'copyJanuary'
          ? group[0].amount
          : action === 'restore'
            ? (original?.amount ?? 0)
            : Math.max(
                0,
                Math.round(
                  line.amount *
                    (action === 'increase5' ? 1.05 : action === 'increase10' ? 1.1 : 0.95) *
                    10 ** precision
                ) /
                  10 ** precision
              );
    return { ...line, amount };
  });
}
export const splitAnnual = (annual: number, precision: number) => {
  const units = amountUnits(annual, precision);
  const base = Math.floor(units / 12);
  const remainder = units % 12;
  return Array.from(
    { length: 12 },
    (_, index) => (base + Number(index < remainder)) / 10 ** precision
  );
};

const groupByAccount = <T extends { account: string }>(rows: T[]): T[][] => {
  const groups = new Map<string, T[]>();
  rows.forEach((row) => {
    if (!groups.has(row.account)) groups.set(row.account, []);
    groups.get(row.account)!.push(row);
  });
  return [...groups.values()];
};
export const draftFromLines = (saved: BudgetLine[]): BudgetLine[] => {
  if (!saved.length) return [];
  return groupByAccount(saved).flatMap((group) =>
    emptyAccount().map((line) => ({
      ...line,
      account: group[0].account,
      amount: group.find((savedLine) => savedLine.month === line.month)?.amount ?? 0,
    }))
  );
};

export function draftFromPrevious(
  previous: Budget,
  source: 'budget' | 'actual',
  accountIds: string[]
): BudgetLine[] {
  const allowed = new Set(accountIds);
  if (source === 'budget') {
    const approved =
      previous.approvedVersion?.lines ?? (previous.status === 'APPROVED' ? previous.lines : []);
    return draftFromLines(approved.filter((line) => allowed.has(line.account)));
  }
  return draftFromLines(
    previous.rows
      .filter((row) => allowed.has(row.account))
      .map((row) => ({
        account: row.account,
        month: row.month,
        amount: Math.max(0, Math.round(row.actual / 1000) * 1000),
      }))
  );
}

export const sumMoney = (values: number[]) => {
  const units = values.reduce((sum, value) => {
    const [whole, fraction = ''] = String(Math.abs(value)).split('.');
    const amount = BigInt(whole) * 10000n + BigInt(fraction.padEnd(4, '0').slice(0, 4) || '0');
    return sum + (value < 0 ? -amount : amount);
  }, 0n);
  return Number(units) / 10000;
};

export function planTotals(lines: BudgetLine[], accounts: BudgetAccount[], precision: number) {
  const income = new Set(
    accounts
      .filter((account) => ['PDP', 'PLN'].includes(account.categoryID))
      .map((account) => account.id)
  );
  return {
    incomeTotal: sumAmounts(
      lines.filter((line) => income.has(line.account)).map((line) => line.amount),
      precision
    ),
    expenseTotal: sumAmounts(
      lines.filter((line) => line.account && !income.has(line.account)).map((line) => line.amount),
      precision
    ),
  };
}
