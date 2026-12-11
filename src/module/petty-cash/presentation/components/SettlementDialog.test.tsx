import { render, screen, userEvent } from '@test-utils';
import type { AdvanceRecord } from '@/module/petty-cash/domain/pettyCashEntities';
import { SettlementDialog } from '@/module/petty-cash/presentation/components/SettlementDialog';

const { submitMutation } = vi.hoisted(() => ({ submitMutation: vi.fn() }));

vi.mock('@/module/petty-cash/presentation/hooks/useAdvanceMutations', () => ({
  useSubmitSettlement: () => ({ isPending: false, mutate: submitMutation }),
}));

vi.mock('@/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const advance = {
  id: 'advance-1',
  advanceNumber: 'PCA/202612/0004',
  amount: 30000,
  attachments: [],
} as unknown as AdvanceRecord;

describe('SettlementDialog', () => {
  it('can clear the PPh declaration after checking it', async () => {
    render(
      <SettlementDialog
        advance={advance}
        opened
        onClose={vi.fn()}
      />
    );

    const declaration = screen.getByRole('checkbox');

    await userEvent.click(declaration);
    expect(declaration).toBeChecked();

    await userEvent.click(declaration);
    expect(declaration).not.toBeChecked();
  });
});
