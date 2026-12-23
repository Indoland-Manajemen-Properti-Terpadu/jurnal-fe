import { describe, expect, it } from 'vitest';
import { receiptQuantities } from './receiptQuantities';

describe('receiptQuantities', () => {
  const items = [
    { product: { unitName: 'pcs' }, receivedQty: 40, rejectedQty: 2 },
    { product: { unitName: 'rim' }, receivedQty: 10, rejectedQty: 0 },
    { product: { unitName: 'pcs' }, receivedQty: 60, rejectedQty: 3 },
  ];

  it('groups received quantities by unit', () => {
    expect(receiptQuantities(items, 'receivedQty')).toBe('100 pcs / 10 rim');
  });

  it('keeps rejected quantities separate', () => {
    expect(receiptQuantities(items, 'rejectedQty')).toBe('5 pcs');
  });
});
