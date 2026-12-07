import {
  cancelOrderAdvance,
  cancelOrderAdvanceRequest,
} from '@/module/purchases/infrastructure/purchaseAdvanceApi';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('@/module/purchases/infrastructure/purchaseHttp', () => ({
  http: { post },
}));

describe('cancelOrderAdvance', () => {
  it('posts the reason to the PO-level advance cancellation route', async () => {
    const result = { purchaseOrder: 'po1' };
    post.mockResolvedValue({ data: result });

    await expect(cancelOrderAdvance('po1', 'Duplicate advance')).resolves.toEqual(result);
    expect(post).toHaveBeenCalledWith('/v1/purchase-orders/po1/advance/cancel', {
      reason: 'Duplicate advance',
    });
  });
});

describe('cancelOrderAdvanceRequest', () => {
  it('posts the reason to the request-specific cancellation route', async () => {
    post.mockResolvedValue({ data: { paymentRequest: { status: 'CANCELLED' } } });

    await cancelOrderAdvanceRequest('po1', 'request1', 'Duplicate request');
    expect(post).toHaveBeenCalledWith('/v1/purchase-orders/po1/advances/request1/cancel', {
      reason: 'Duplicate request',
    });
  });
});
