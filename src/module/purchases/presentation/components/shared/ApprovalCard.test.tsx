import type { ActivityEntry } from '@/module/purchases/domain/activityLog';
import type { ApprovalState } from '@/module/purchases/domain/purchaseCommon';
import { useActivity } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { render, screen } from '@test-utils';
import { ApprovalCard } from './ApprovalCard';

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useActivity: vi.fn(),
}));

const useActivityMock = vi.mocked(useActivity);

const activityEntry: ActivityEntry = {
  id: 'event-1',
  action: 'APPROVE',
  label: 'Disetujui',
  step: 1,
  totalSteps: 2,
  stageLabel: 'Permintaan',
  roleName: 'Super Admin',
  byName: 'Firman Bubut',
  at: '2026-12-09T11:06:00+07:00',
  note: '',
  text: 'Disetujui, langkah 1 dari 2',
};

const approval: ApprovalState = {
  plan: [],
  entries: [],
  pending: [],
  canDecide: false,
  rejectionReason: null,
  rejectedAt: null,
};

describe('ApprovalCard decision log layout', () => {
  beforeEach(() => {
    useActivityMock.mockReturnValue({
      data: [activityEntry],
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useActivity>);
  });

  it('uses the request-style event label, actor line and separate timestamp', () => {
    render(
      <ApprovalCard
        kind="paymentRequest"
        id="request-1"
        approval={approval}
        status="PAID"
        canApprove={false}
        onApprove={vi.fn()}
        onReject={vi.fn()}
      />
    );

    expect(screen.getByText('Disetujui langkah 1 dari 2')).toBeInTheDocument();
    expect(screen.getByText('Firman Bubut (Super Admin) dari Permintaan')).toBeInTheDocument();
    expect(screen.getByText(/^\d{1,2} [A-Za-zÀ-ÿ]+ 2026, \d{2}:\d{2}$/)).toBeInTheDocument();
  });
});
