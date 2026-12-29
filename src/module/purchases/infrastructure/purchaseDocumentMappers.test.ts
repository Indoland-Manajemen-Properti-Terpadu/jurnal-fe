import { describe, expect, it } from 'vitest';
import type {
  PurchaseBillDto,
  PurchaseOrderDto,
  PurchaseReturnDto,
} from '@/module/purchases/infrastructure/purchaseDto';
import {
  toPurchaseBill,
  toPurchaseOrder,
  toPurchaseReturn,
} from '@/module/purchases/infrastructure/purchaseDocumentMappers';

describe('toPurchaseOrder commercial items', () => {
  it('keeps the vendor-facing CBD goods separate from accounting items', () => {
    const dto = {
      id: 'po-1',
      transactionNumber: 'PO/2026/12/0001',
      transactionDate: '2026-12-01',
      createdBy: 'user-1',
      createdAt: '2026-12-01T00:00:00Z',
      vendor: { id: 'vendor-1', displayName: 'Vendor' },
      status: 'SENT',
      items: [],
      subtotal: 805_000,
      total: 805_000,
      finalAmount: 805_000,
      discountAmount: 0,
      taxAmount: 0,
      withholdingAmount: 0,
      commercialItems: [
        {
          description: 'Plastik Sampah',
          quantity: 35,
          unit: 'Pack',
          unitPrice: 23_000,
          amount: 805_000,
          receivedQty: 0,
          billedQty: 0,
          physicalItemId: 'physical-1',
          billingItemId: 'advance-1',
          billingQuantity: 1,
        },
      ],
    } as unknown as PurchaseOrderDto;

    const order = toPurchaseOrder(dto);
    expect(order.items).toEqual([]);
    expect(order.commercialItems).toMatchObject([
      {
        description: 'Plastik Sampah',
        quantity: 35,
        unitName: 'Pack',
        unitPrice: 23_000,
        amount: 805_000,
        billingItemId: 'advance-1',
        billingQuantity: 1,
      },
    ]);
  });
});

describe('toPurchaseBill return references', () => {
  it('preserves saved bill attachment kinds from the bill detail response', () => {
    const dto = {
      id: 'bill-1',
      transactionNumber: 'FKT/2026/12/0001',
      transactionDate: '2026-12-01',
      createdBy: 'user-1',
      createdAt: '2026-12-01T00:00:00.000Z',
      subtotal: 0,
      discountAmount: 0,
      taxAmount: 0,
      total: 0,
      withholdingAmount: 0,
      finalAmount: 0,
      vendor: { id: 'vendor-1', displayName: 'Vendor' },
      status: 'DRAFT',
      items: [],
      paidAmount: 0,
      returnedAmount: 0,
      creditAppliedAmount: 0,
      remainingAmount: 0,
      attachments: [
        {
          _id: 'vendor-file',
          fileName: 'invoice-vendor.pdf',
          filePath: 'uploads/invoice-vendor.pdf',
          kind: 'VENDOR_INVOICE',
          kindLabel: 'Invoice vendor',
        },
        {
          _id: 'tax-file',
          fileName: 'faktur-pajak.pdf',
          filePath: 'uploads/faktur-pajak.pdf',
          kind: 'TAX_INVOICE',
          kindLabel: 'Faktur pajak',
        },
      ],
    } as unknown as PurchaseBillDto;

    expect(toPurchaseBill(dto).attachments).toMatchObject([
      { id: 'vendor-file', name: 'invoice-vendor.pdf', kind: 'VENDOR_INVOICE' },
      { id: 'tax-file', name: 'faktur-pajak.pdf', kind: 'TAX_INVOICE' },
    ]);
  });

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
    expect(
      toPurchaseReturn({
        ...dto,
        taxDetails: [
          {
            tax: { id: 'pph', name: 'PPh 2%' },
            rate: 2,
            dppAmount: 250_000,
            impact: 'deduct',
            amount: -5_000,
          },
        ],
      }).taxDetails
    ).toMatchObject([{ id: 'pph', impact: 'deduct', amount: -5_000 }]);
  });
});
