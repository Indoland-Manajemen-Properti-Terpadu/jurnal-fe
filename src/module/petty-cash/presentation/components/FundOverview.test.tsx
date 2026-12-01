import { render, screen } from '@test-utils';
import type { PettyCashFund } from '@/module/petty-cash/domain/pettyCashEntities';
import { FundOverview } from './FundOverview';

vi.mock('./FundLedgerLink', () => ({ FundLedgerLink: () => null }));

const fund = {
  id: 'f1',
  code: 'PC-HQ',
  name: 'Kas Kecil HQ',
  account: { id: 'a1', name: 'Kas Kecil', accountNumber: '1-10001' },
  custodian: { id: 'u1', name: 'Siti' },
  status: 'ACTIVE',
  pagu: 500000,
  lastCountAt: null,
  pockets: [],
  settings: { voucherApprovalThreshold: null, attachmentRequiredThreshold: null },
  balance: {
    cashBalance: null,
    availableCash: null,
    pendingVoucherAmount: null,
    outstandingAdvanceAmount: null,
    unsettledVariance: null,
    replenishmentAmount: null,
    availableCashRatio: null,
    needsReplenishment: false,
    isBalanced: false,
  },
} as unknown as PettyCashFund;

describe('FundOverview', () => {
  it('keeps the page open when the service has not supplied some amounts', () => {
    render(<FundOverview fund={fund} />);

    expect(screen.getByText('PC-HQ · Kas Kecil HQ')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
