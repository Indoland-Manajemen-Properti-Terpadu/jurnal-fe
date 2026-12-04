import { render, screen } from '@test-utils';
import { PaymentStagesCard } from './PaymentStagesCard';

describe('PaymentStagesCard', () => {
  it('shows each server-provided label without rebuilding the schedule', () => {
    render(
      <PaymentStagesCard
        stages={[
          { label: 'Termin 1: 40% setelah BAPP' },
          { label: 'Pelunasan: 60% setelah BAPP akhir' },
        ]}
      />
    );

    expect(screen.getByText('Termin pembayaran')).toBeInTheDocument();
    expect(screen.getByText('Termin 1: 40% setelah BAPP')).toBeInTheDocument();
    expect(screen.getByText('Pelunasan: 60% setelah BAPP akhir')).toBeInTheDocument();
  });

  it('does not render an empty card', () => {
    render(<PaymentStagesCard stages={[]} />);
    expect(screen.queryByText('Termin pembayaran')).not.toBeInTheDocument();
  });
});
