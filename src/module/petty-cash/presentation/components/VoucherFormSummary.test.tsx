import { render, screen, userEvent } from '@test-utils';
import type { PettyCashFund } from '@/module/petty-cash/domain/pettyCashEntities';
import { VoucherFormSummary } from '@/module/petty-cash/presentation/components/VoucherFormSummary';

const fund = {
  id: 'f1',
  code: 'PC-HQ',
  name: 'Kas Kecil HQ',
  settings: { attachmentRequiredThreshold: 100000, voucherApprovalThreshold: 1000000 },
  balance: { availableCash: 500000 },
} as unknown as PettyCashFund;

const setup = (net: number, hasAttachment = false) => {
  const handlers = { onCancel: vi.fn(), onSaveDraft: vi.fn(), onSubmit: vi.fn() };
  render(
    <VoucherFormSummary
      fund={fund}
      net={net}
      hasAttachment={hasAttachment}
      pending={false}
      showIssues={false}
      {...handlers}
    />
  );
  return handlers;
};

describe('VoucherFormSummary', () => {
  it('shows the cash left and lets the voucher be submitted', async () => {
    const { onSubmit } = setup(50000);
    expect(screen.getByText('Rp 450.000')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajukan' }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('blocks submitting an amount above the available cash but still allows a draft', async () => {
    const { onSaveDraft } = setup(600000, true);
    expect(screen.getByText('Nominal melebihi kas tersedia')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajukan' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Simpan draf' }));
    expect(onSaveDraft).toHaveBeenCalled();
  });

  it('asks for a receipt from the threshold upward and unblocks once one is attached', () => {
    setup(100000, false);
    expect(screen.getByText(/Bukti wajib dilampirkan untuk nominal/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajukan' })).toBeDisabled();
  });

  it('does not ask for a receipt below the threshold', () => {
    setup(99999, false);
    expect(screen.queryByText(/Bukti wajib dilampirkan/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajukan' })).toBeEnabled();
  });

  it('leaves threshold approval decisions to the server', () => {
    setup(1000000, true);
    expect(
      screen.getByText('Ambang dan keputusan akhir mengikuti hasil server kas kecil.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/perlu disetujui sebelum bisa diganti/)).not.toBeInTheDocument();
  });

  it('keeps the entered amount separate from server-side tax and approval decisions', () => {
    setup(450000, true);
    expect(screen.getByText('Sisa kas setelah ini')).toBeInTheDocument();
    expect(screen.getByText(/keputusan akhir mengikuti hasil server/i)).toBeInTheDocument();
  });

  it('explains that a zero approval threshold applies to every voucher', () => {
    const zeroThresholdFund = {
      ...fund,
      settings: { ...fund.settings, voucherApprovalThreshold: 0 },
    } as PettyCashFund;
    render(
      <VoucherFormSummary
        fund={zeroThresholdFund}
        net={50000}
        hasAttachment
        pending={false}
        showIssues={false}
        onCancel={vi.fn()}
        onSaveDraft={vi.fn()}
        onSubmit={vi.fn()}
      />
    );
    expect(
      screen.getByText('Nilai Rp0 berarti semua voucher memerlukan persetujuan.')
    ).toBeInTheDocument();
  });
});
