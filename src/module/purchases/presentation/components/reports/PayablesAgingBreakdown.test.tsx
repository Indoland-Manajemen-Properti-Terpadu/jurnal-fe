import { render, screen, userEvent } from '@test-utils';
import { PayablesAgingBreakdown } from './PayablesAgingBreakdown';

describe('PayablesAgingBreakdown', () => {
  it('filters the report to the selected aging bucket', async () => {
    const onSelect = vi.fn();
    render(
      <PayablesAgingBreakdown
        totals={{
          billCount: 3,
          totalRemaining: 1_000,
          current: 400,
          days1to30: 300,
          days31to60: 200,
          days61to90: 50,
          over90: 50,
        }}
        precision={0}
        activeAge="all"
        onSelect={onSelect}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /1–30 hari/i }));
    expect(onSelect).toHaveBeenCalledWith('days1to30');
  });
});
