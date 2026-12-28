import { describe, expect, it } from 'vitest';
import { mapProduct } from './productMapper';

const importedProductDto = {
  id: 'imported',
  name: 'QA unit import',
  unit: { id: 'base', name: 'pcs' },
  buyingInfo: { isPurchased: true, unitPrice: 1000, unit: { _id: 'buy', name: 'box' } },
  sellingInfo: { isSold: true, unitPrice: 1500.5, unit: { id: 'sell', name: 'pack' } },
};

describe('PRO-186 product price units', () => {
  it('keeps buying, selling and stock units separate without converting either price', () => {
    const product = mapProduct(importedProductDto);
    expect(product.unit).toBe('pcs');
    expect(product.buyingInfo).toMatchObject({ unit: 'box', unitId: 'buy', unitPrice: 1000 });
    expect(product.sellingInfo).toMatchObject({ unit: 'pack', unitId: 'sell', unitPrice: 1500.5 });
  });

  it('uses the stock unit only when legacy data omits the transaction unit', () => {
    const product = mapProduct({
      unit: { id: 'base', name: 'pcs' },
      buyingInfo: { isPurchased: true, unitPrice: 1000 },
    });
    expect(product.buyingInfo).toMatchObject({ unit: 'pcs', unitId: 'base' });
  });

  it('never substitutes the stock label for a different unpopulated transaction unit id', () => {
    const product = mapProduct({
      ...importedProductDto,
      buyingInfo: { ...importedProductDto.buyingInfo, unit: '000000000000000000000012' },
    });
    expect(product.buyingInfo).toMatchObject({
      unit: null,
      unitId: '000000000000000000000012',
      unitPrice: 1000,
    });
  });
});
