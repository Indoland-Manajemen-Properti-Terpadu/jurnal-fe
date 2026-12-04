import { describe, expect, it } from 'vitest';
import type {
  PurchaseBillDto,
  PurchaseReturnDto,
} from '@/module/purchases/infrastructure/purchaseDto';
import {
  toPurchaseBill,
  toPurchaseReturn,
} from '@/module/purchases/infrastructure/purchaseDocumentMappers';

describe('toPurchaseBill return references', () => {
  it('maps return transaction numbers for the bill detail related-documents card', () => {
    const dto = {
      id: 'bill-1',
      transactionNumber: 'FPP/2026/12/0001',
      transactionDate: '2026-12-01',
      createdBy: 'user-1',
      createdAt: '2026-12-01T00:00:00.000Z',
      subtotal: 0,
      discountAmount: 0,
      taxAmount: 0,
      total: 0,
      retentionAmount: 3_000,
      withholdingAmount: 0,
      finalAmount: 0,
      vendor: { id: 'vendor-1', displayName: 'Vendor' },
      status: 'VERIFIED',
      items: [],
      paidAmount: 0,
      returnedAmount: 0,
      creditAppliedAmount: 0,
      remainingAmount: 0,
      returnRefs: [{ id: 'return-1', transactionNumber: 'RB/2026/12/0001', status: 'POSTED' }],
    } as unknown as PurchaseBillDto;

    expect(toPurchaseBill(dto).returnRefs).toEqual([
      { id: 'return-1', number: 'RB/2026/12/0001', status: 'POSTED' },
    ]);
    expect(toPurchaseBill(dto).retentionAmount).toBe(3_000);
  });

  it('keeps the BAST date supplied with a retention release', () => {
    const dto = {
      id: 'release-1',
      transactionNumber: 'FKT/RET/1',
      transactionDate: '2026-12-03',
      createdBy: 'user-1',
      createdAt: '2026-12-03T00:00:00.000Z',
      subtotal: 0,
      discountAmount: 0,
      taxAmount: 0,
      total: 3_750_000,
      withholdingAmount: 75_000,
      finalAmount: 3_675_000,
      kind: 'RETENTION_RELEASE',
      retentionRelease: { bastNumber: 'BAST-001', releaseDate: '2026-12-02T00:00:00.000Z' },
      vendor: { id: 'vendor-1', displayName: 'Vendor' },
      status: 'VERIFIED',
      items: [],
      paidAmount: 0,
      returnedAmount: 0,
      creditAppliedAmount: 0,
      remainingAmount: 3_675_000,
    } as unknown as PurchaseBillDto;

    expect(toPurchaseBill(dto)).toMatchObject({
      bastNumber: 'BAST-001',
      bastDate: '2026-12-02',
    });
  });
});

describe('toPurchaseReturn journal reference', () => {
  it('maps journalTransaction for the return detail journal table', () => {
    const dto = {
      id: 'return-1',
      transactionNumber: 'RB/2026/12/0001',
      transactionDate: '2026-12-01',
      createdBy: 'user-1',
      createdAt: '2026-12-01T00:00:00.000Z',
      vendor: { id: 'vendor-1', displayName: 'Vendor' },
      bill: 'bill-1',
      reason: 'Barang rusak',
      status: 'POSTED',
      items: [],
      amount: 250_000,
      discountAmount: 0,
      net: 250_000,
      taxAmount: 0,
      withholdingAmount: 0,
      finalAmount: 250_000,
      journalTransaction: 'journal-1',
    } as unknown as PurchaseReturnDto;

    expect(toPurchaseReturn(dto).journalId).toBe('journal-1');
  });
});
