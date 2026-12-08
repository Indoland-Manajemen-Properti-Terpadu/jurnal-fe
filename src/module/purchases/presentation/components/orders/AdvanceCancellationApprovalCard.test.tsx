import { render, screen } from '@test-utils';
import type { AdvanceCancellationApproval } from '@/module/purchases/domain/purchaseDocuments';
import { AdvanceCancellationApprovalCard } from './AdvanceCancellationApprovalCard';

const cancellation: AdvanceCancellationApproval = {
  status: 'PENDING_APPROVAL',
  reason: 'DP tidak lagi diperlukan',
  requestedAt: '2026-12-08T03:00:00.000Z',
  requestedBy: 'Rizky',
  approval: {
    plan: [
      { name: 'Finance', mode: 'ANY', roles: [{ id: 'chief-finance', name: 'Chief Finance' }] },
    ],
    entries: [],
    pending: [
      {
        level: 1,
        name: 'Finance',
        mode: 'ANY',
        roles: [{ id: 'chief-finance', name: 'Chief Finance', approved: false }],
      },
    ],
    canDecide: true,
    rejectionReason: null,
    rejectedAt: null,
  },
};

describe('AdvanceCancellationApprovalCard', () => {
  it('shows the pending approver and decision controls without cancelling the DP immediately', () => {
    const onApprove = vi.fn();
    const onReject = vi.fn();
    render(
      <AdvanceCancellationApprovalCard
        cancellation={cancellation}
        onApprove={onApprove}
        onReject={onReject}
      />
    );

    expect(screen.getByText('Menunggu persetujuan')).toBeInTheDocument();
    expect(screen.getByText('DP tidak lagi diperlukan')).toBeInTheDocument();
    expect(screen.getByText('Chief Finance')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Setujui' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tolak' })).toBeInTheDocument();
    expect(onApprove).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
  });
});
