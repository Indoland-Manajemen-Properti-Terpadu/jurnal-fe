import { describe, expect, it } from 'vitest';
import { notificationLink } from './notificationLink';

describe('notificationLink', () => {
  it.each([
    ['/stock/transfers/t1', '/inventory/stock-movements/transfers/t1'],
    ['/purchase/requests/r1', '/purchases/requests/r1'],
    ['/purchase/receipts/g1', '/purchases/receipts/g1'],
    ['/purchase/payment-requests/p1', '/purchases/payment-requests/p1'],
    ['/petty-cash/vouchers/v1', '/bank-cash/petty-cash'],
    ['/petty-cash/counts/c1', '/bank-cash/petty-cash'],
    ['/petty-cash/reimbursements/r1', '/bank-cash/petty-cash'],
    ['/petty-cash/advances/a1', '/bank-cash/petty-cash'],
    ['/asset-reports/a1', '/assets/needs-you'],
    ['/finance/cost/e1', '/finance/cost/e1'],
    ['/budget-planning?year=2026', '/budget-planning?year=2026'],
  ])('maps %s to %s', (input, expected) => {
    expect(notificationLink(input)).toBe(expected);
  });

  it('rejects external and protocol-relative destinations', () => {
    expect(notificationLink('https://example.com')).toBeNull();
    expect(notificationLink('//example.com')).toBeNull();
  });
});
