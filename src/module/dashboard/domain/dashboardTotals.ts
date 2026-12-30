import { sumAmounts, subtractAmounts } from './dashboardMoney';
import type { AgingBucket, MonthlyPoint } from './dashboardTypes';

export const getTrendTotals = (points: MonthlyPoint[]) => {
  const invoiced = sumAmounts(points.map((p) => p.invoiced));
  const collected = sumAmounts(points.map((p) => p.collected));
  return { invoiced, collected, uncollected: Math.max(0, subtractAmounts(invoiced, collected)) };
};

export const getAgingTotals = (buckets: AgingBucket[]) => ({
  amount: sumAmounts(buckets.map((b) => b.amount)),
  count: buckets.reduce((acc, b) => acc + b.count, 0),
});

/** Sum of the positive parts: negative balances do not reduce a composition total. */
export const sumPositive = (values: number[]): number =>
  sumAmounts(values.map((v) => Math.max(0, v)));

/** A share as a whole percent that never rounds a real part to 0 or an incomplete one to 100. */
export const shareLabel = (part: number, whole: number): string => {
  if (whole <= 0 || part <= 0) return '0%';
  if (part >= whole) return '100%';
  const percent = (part / whole) * 100;
  if (percent < 1) return '<1%';
  return percent > 99 ? '>99%' : `${Math.round(percent)}%`;
};

/**
 * Ring widths in percent for a composition. A part with an amount never gets less than `min`, or it
 * would vanish next to a dominant one; the larger parts give up that room in proportion. The exact
 * share stays in the label.
 */
export const ringShares = (values: number[], min = 4): number[] => {
  const parts = values.map((value) => Math.max(0, value));
  const total = parts.reduce((acc, value) => acc + value, 0);
  if (total <= 0) return parts.map(() => 0);
  const shares = parts.map((value) => (value / total) * 100);
  const isSmall = (share: number) => share > 0 && share < min;
  const smallCount = shares.filter(isSmall).length;
  const extra = shares.reduce((acc, share) => acc + (isSmall(share) ? min - share : 0), 0);
  if (smallCount === 0) return shares;
  const spare = shares.reduce((acc, share) => acc + (share > min ? share - min : 0), 0);
  return shares.map((share) => {
    if (isSmall(share)) return min;
    return share > min ? share - (extra * (share - min)) / spare : share;
  });
};
