import { describe, expect, it } from 'vitest';
import { advancePaidPercent, orderAdvanceBreakdown } from './orderAdvanceBreakdown';

describe('orderAdvanceBreakdown', () => {
  it('separates the DP price, discount, net tax base and VAT', () => {
    expect(
      orderAdvanceBreakdown([{ amount: 3240000, discountAmount: 100000, taxAmount: 345400 }])
    ).toEqual({ price: 324000000, discount: 10000000, net: 314000000, tax: 34540000 });
  });

  it('uses the paid and payable amounts for payment progress', () => {
    expect(advancePaidPercent(3485400, 3485400)).toBe(100);
    expect(advancePaidPercent(0, 3485400)).toBe(0);
    expect(advancePaidPercent(1742700, 3485400)).toBe(50);
  });
});
