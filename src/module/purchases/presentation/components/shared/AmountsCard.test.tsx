import { render, screen } from '@test-utils';
import { AmountsCard } from './AmountsCard';

describe('bill cost summary with retention', () => {
  it('explains the amount owed by showing the server retention before the payable', () => {
    render(
      <AmountsCard
        subtotal={48_000_000}
        discountAmount={0}
        taxAmount={5_280_000}
        retentionAmount={3_000_000}
        withholdingAmount={0}
        subtitle="Faktur termin"
        closing={{ label: 'Sisa hutang', value: 50_280_000 }}
      />
    );

    expect(screen.getByText('Retensi ditahan').parentElement).toHaveTextContent(/3\.000\.000/);
    expect(screen.getByText('Sisa hutang').parentElement).toHaveTextContent(/50\.280\.000/);
  });
});
