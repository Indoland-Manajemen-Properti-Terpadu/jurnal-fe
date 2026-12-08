import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@test-utils';
import type { PaymentRequest } from '@/module/purchases/domain/paymentRequest';
import type { PaymentRequestReadiness } from '@/module/purchases/presentation/hooks/usePaymentRequestReadiness';
import { PaymentRequestActionBar } from './PaymentRequestActionBar';

const mutations = vi.hoisted(() => ({ submit: vi.fn(), cancel: vi.fn() }));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseAccess', () => ({
  usePurchaseAccess: () => ({ can: () => true }),
}));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseMutations', () => ({
  useSubmitPaymentRequest: () => ({ mutate: mutations.submit, isPending: false }),
  useCancelPaymentRequest: () => ({ mutate: mutations.cancel, isPending: false }),
}));

const request = {
  id: 'pr-1',
  number: 'PR/2026/12/0001',
  kind: 'SETTLEMENT',
  status: 'DRAFT',
} as PaymentRequest;

const ready: PaymentRequestReadiness = {
  missingProforma: false,
  missingVendors: [],
  bankCheckIncomplete: false,
  bankCheckPending: false,
  bankCheckFailed: false,
  fundingAccountMissing: false,
  paymentScheduleMissing: false,
  fundingInsufficient: false,
  fundingCheckPending: false,
  fundingCheckFailed: false,
  fundingShortage: 0,
};

const renderBar = (readiness: PaymentRequestReadiness) =>
  render(
    <MemoryRouter>
      <PaymentRequestActionBar doc={request} readiness={readiness} />
    </MemoryRouter>
  );

describe('PaymentRequestActionBar funding guard', () => {
  beforeEach(() => {
    mutations.submit.mockReset();
    mutations.cancel.mockReset();
  });

  it('blocks approval submission when the selected source account is underfunded', () => {
    renderBar({ ...ready, fundingInsufficient: true, fundingShortage: 125000 });

    expect(screen.getByRole('button', { name: /ajukan untuk persetujuan/i })).toBeDisabled();
    expect(mutations.submit).not.toHaveBeenCalled();
  });

  it('enables approval submission when the funding checks pass', () => {
    renderBar(ready);

    expect(screen.getByRole('button', { name: /ajukan untuk persetujuan/i })).toBeEnabled();
  });
});
