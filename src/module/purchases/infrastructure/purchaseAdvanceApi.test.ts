import {
  approveOrderAdvanceCancellation,
  cancelOrderAdvance,
  cancelOrderAdvanceRequest,
  rejectOrderAdvanceCancellation,
} from '@/module/purchases/infrastructure/purchaseAdvanceApi';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('@/module/purchases/infrastructure/purchaseHttp', () => ({
  http: { post },
}));

describe('cancelOrderAdvance', () => {
  it('posts the reason to the PO-level advance cancellation route', async () => {
    const result = {
      advanceCancellationApproval: { status: 'PENDING_APPROVAL' },
    };
    post.mockResolvedValue({ data: result });

    await expect(cancelOrderAdvance('po1', 'Duplicate advance')).resolves.toEqual(result);
    expect(post).toHaveBeenCalledWith('/v1/purchase-orders/po1/advance/cancel', {
      reason: 'Duplicate advance',
    });
  });
});

describe('deciding a PO-level advance cancellation', () => {
  it('posts an optional approval note to the approval route', async () => {
    post.mockResolvedValue({
      data: { advanceCancellationApproval: { status: 'PENDING_APPROVAL' } },
    });

    await approveOrderAdvanceCancellation('po1', 'Checked');
    expect(post).toHaveBeenCalledWith('/v1/purchase-orders/po1/advance/cancel/approve', {
      note: 'Checked',
    });
  });

  it('posts a required rejection reason to the rejection route', async () => {
    post.mockResolvedValue({ data: { advanceCancellationApproval: { status: 'REJECTED' } } });

    await rejectOrderAdvanceCancellation('po1', 'DP is still needed');
    expect(post).toHaveBeenCalledWith('/v1/purchase-orders/po1/advance/cancel/reject', {
      reason: 'DP is still needed',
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
