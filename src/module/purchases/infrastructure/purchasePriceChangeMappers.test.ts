import { toPriceChangeRequest } from '@/module/purchases/infrastructure/purchasePriceChangeMappers';
import { toPurchaseOrder } from '@/module/purchases/infrastructure/purchaseDocumentMappers';
import type { PurchaseOrderDto } from '@/module/purchases/infrastructure/purchaseDto';

describe('price change response mapping', () => {
  it('maps PO references, changed prices, and the active approval stage', () => {
    expect(
      toPriceChangeRequest({
        id: 'change-1',
        status: 'PENDING_APPROVAL',
        purchaseOrder: { id: 'order-1', transactionNumber: 'PO/2026/11/0001' },
        reason: 'Invoice vendor berubah',
        vendorInvoiceNumber: 'INV-01',
        vendorInvoiceTotal: 1_250,
        items: [
          {
            purchaseOrderItem: { id: 'line-1', description: 'Meja rapat' },
            description: 'Meja rapat',
            oldUnitPrice: 1_000,
            newUnitPrice: 1_250,
          },
        ],
        approvalPlan: [
          {
            name: 'Chief Finance',
            mode: 'ALL',
            roles: [{ role: 'CHIEF_FINANCE', name: 'Chief Finance' }],
          },
          {
            name: 'Building Manager',
            mode: 'ANY',
            roles: [{ role: 'BUILDING_MANAGER', name: 'Building Manager' }],
          },
        ],
        approvals: [],
        pendingApprovers: [
          {
            level: 0,
            name: 'Chief Finance',
            mode: 'ALL',
            roles: [{ id: 'CHIEF_FINANCE', name: 'Chief Finance', approved: false }],
          },
        ],
        approvalStage: 0,
        canDecide: true,
      })
    ).toMatchObject({
      id: 'change-1',
      status: 'PENDING_APPROVAL',
      purchaseOrderId: 'order-1',
      purchaseOrderNumber: 'PO/2026/11/0001',
      vendorInvoiceTotal: 1_250,
      items: [
        {
          purchaseOrderItemId: 'line-1',
          description: 'Meja rapat',
          oldUnitPrice: 1_000,
          newUnitPrice: 1_250,
        },
      ],
      approvalStage: 0,
      canDecide: true,
      plan: [
        {
          name: 'Chief Finance',
          mode: 'ALL',
          roles: [{ id: 'CHIEF_FINANCE', name: 'Chief Finance' }],
        },
        {
          name: 'Building Manager',
          mode: 'ANY',
          roles: [{ id: 'BUILDING_MANAGER', name: 'Building Manager' }],
        },
      ],
      pending: [{ level: 0, name: 'Chief Finance', mode: 'ALL' }],
    });
  });

  it('maps a missing pending request to null on order detail', () => {
    expect(toPriceChangeRequest(null)).toBeNull();
  });

  it('reads previousUnitPrice from the live approval response', () => {
    const result = toPriceChangeRequest({
      id: 'change-2',
      status: 'PENDING_APPROVAL',
      items: [{ purchaseOrderItem: 'item-1', previousUnitPrice: 55000, newUnitPrice: 60000 }],
    });
    expect(result?.items[0].oldUnitPrice).toBe(55000);
  });

  it('maps the server price-change history and approval details on an order', () => {
    const order = toPurchaseOrder({
      id: 'order-1',
      transactionNumber: 'PO-001',
      transactionDate: '2026-12-01',
      createdBy: 'user-1',
      createdAt: '2026-12-01T00:00:00.000Z',
      subtotal: 1_250_000,
      discountAmount: 0,
      taxAmount: 0,
      total: 1_250_000,
      withholdingAmount: 0,
      finalAmount: 1_250_000,
      vendor: { id: 'vendor-1', displayName: 'Vendor' },
      purchaseRequest: 'request-1',
      status: 'SENT',
      items: [],
      priceChangeHistory: [
        {
          id: 'change-1',
          status: 'APPROVED',
          reason: 'Perubahan harga vendor',
          createdAt: '2026-12-02T00:00:00.000Z',
          submittedAt: '2026-12-02T01:00:00.000Z',
          items: [
            {
              purchaseOrderItem: { id: 'line-1', description: 'Perangkat' },
              previousUnitPrice: 1_000_000,
              newUnitPrice: 1_250_000,
              unitPriceDelta: 250_000,
              unbilledQty: 1,
              unbilledReceivedQty: 1,
              unbilledAmountImpact: 250_000,
            },
          ],
          approvals: [
            {
              level: 0,
              role: 'CHIEF_FINANCE',
              roleName: 'Chief Finance',
              by: 'user-2',
              at: '2026-12-02T02:00:00.000Z',
              note: 'Disetujui',
            },
          ],
        },
      ],
    } as unknown as PurchaseOrderDto);

    expect(order.priceChangeHistory).toMatchObject([
      {
        id: 'change-1',
        status: 'APPROVED',
        reason: 'Perubahan harga vendor',
        createdAt: '2026-12-02T00:00:00.000Z',
        submittedAt: '2026-12-02T01:00:00.000Z',
        items: [
          {
            oldUnitPrice: 1_000_000,
            newUnitPrice: 1_250_000,
            unitPriceDelta: 250_000,
            unbilledQty: 1,
            unbilledReceivedQty: 1,
            unbilledAmountImpact: 250_000,
          },
        ],
        entries: [{ roleName: 'Chief Finance', note: 'Disetujui' }],
      },
    ]);
  });
});
